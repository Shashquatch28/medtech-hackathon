"""'Talk to Dr Raj': starts and ends Tavus AI-avatar conversations that explain a result.

The Tavus key lives only in this service's environment and never reaches the browser.
Only de-identified result facts are accepted (validated below): no name, patient
reference, screening ID or image. Mirrors frontend/src/lib/explainer.ts.

Environment:
  TAVUS_API_KEY   Tavus API key (required to enable Dr Raj)
  TAVUS_PAL_ID    the Dr Raj PAL / persona (legacy name TAVUS_PERSONA_ID)
  TAVUS_FACE_ID   optional face override (legacy TAVUS_REPLICA_ID)
  TAVUS_API_BASE  default https://tavusapi.com (tests point it elsewhere)
  TAVUS_DAILY_LIMIT  calls allowed in any 24 hours, all visitors together (default 20)

The service has no login, so the daily limit is what caps the Tavus bill on a public
address: at most TAVUS_DAILY_LIMIT calls of 5 minutes each. The count is kept in memory
and starts again when the service restarts.
"""

import json
import os
import re
import threading
import time
import urllib.error
import urllib.request
from collections import deque
from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, Field, model_validator

from .service import ServiceError

Language = Literal["en", "hi", "mr"]


def _one_line(max_len: int):
    def clean(value: str) -> str:
        return re.sub(r"[\r\n\t]+", " ", value).strip()[:max_len]

    return AfterValidator(clean)


Line = Annotated[str, Field(max_length=400), _one_line(160)]


class ExplainerFacts(BaseModel):
    outcome: Literal["refer", "routine", "deferred"]
    grade: int | None = Field(ge=0, le=4)
    gradeLabel: Annotated[str, Field(max_length=80), _one_line(40)] | None = None
    confidence: float = Field(ge=0, le=1)
    recommendation: Annotated[str, Field(min_length=1, max_length=400), _one_line(200)]
    lesions: list[Line] = Field(default_factory=list, max_length=6)
    riskBand: Literal["low", "moderate", "high"]
    riskScore: float = Field(ge=0, le=1)
    imageOnly: bool = False
    raising: list[Line] = Field(default_factory=list, max_length=4)
    lowering: list[Line] = Field(default_factory=list, max_length=2)

    @model_validator(mode="after")
    def deferred_has_no_grade(self):
        if (self.outcome == "deferred") != (self.grade is None):
            raise ValueError("a deferred result has no grade, and only a deferred result lacks one")
        return self


class ConversationRequest(BaseModel):
    facts: ExplainerFacts
    language: Language


class Conversation(BaseModel):
    conversation_id: str
    conversation_url: str


# Tavus `properties.languages`: the first entry is the opening language.
TAVUS_LANGUAGES: dict[str, list[str]] = {"en": ["en-in", "hi"], "hi": ["hi", "en-in"], "mr": ["mr", "hi", "en-in"]}

# Spoken first; always discloses that Dr Raj is an AI, not a doctor. Translations are drafts.
GREETING = {
    "en": "Namaste, I am Dr Raj, an AI assistant. I am not a real doctor, but I can explain your eye screening result in simple words. Shall we begin?",
    "hi": "नमस्ते, मैं डॉ. राज हूँ, एक AI सहायक। मैं असली डॉक्टर नहीं हूँ, लेकिन आपकी आँखों की जाँच का परिणाम आसान शब्दों में समझा सकता हूँ। क्या हम शुरू करें?",
    "mr": "नमस्कार, मी डॉ. राज, एक AI सहाय्यक आहे. मी खरा डॉक्टर नाही, पण तुमच्या डोळ्यांच्या तपासणीचा निकाल सोप्या शब्दांत समजावून सांगू शकतो. सुरू करूया का?",
}
LANG_NAME = {"en": "English (Indian English)", "hi": "Hindi", "mr": "Marathi"}


def fact_lines(f: ExplainerFacts) -> list[str]:
    pct = round(f.confidence * 100)
    lines = [
        f"The AI was not confident ({pct}%), so a specialist will grade the photo"
        if f.outcome == "deferred"
        else f"ICDR grade {f.grade} ({f.gradeLabel}), {'referable' if f.outcome == 'refer' else 'not referable'}, AI confidence {pct}%",
        f"Recommendation: {f.recommendation}",
        f"Overall risk: {f.riskBand} ({f.riskScore:.2f}){', from the eye photo only' if f.imageOnly else ''}",
    ]
    if f.lesions:
        lines.append("Signs seen: " + "; ".join(f.lesions))
    if f.raising:
        lines.append("Raising the risk: " + "; ".join(f.raising))
    if f.lowering:
        lines.append("Lowering the risk: " + "; ".join(f.lowering))
    return lines


def context_text(f: ExplainerFacts, lang: str) -> str:
    lines = [
        "Screening result to explain to the patient (from the RetinaProof prototype; values may be placeholder demo data):",
        *(f"- {line}" for line in fact_lines(f)),
    ]
    if f.outcome == "deferred":
        lines.append(
            "Important: the AI deferred this case. Do NOT state or guess any grade. Explain that a specialist "
            "double-checks unclear photos for safety, and that this is not bad news by itself."
        )
    lines += [
        f"Speak {LANG_NAME[lang]} unless the patient switches language. The patient is at a primary health centre right after the screening.",
        "Keep each answer to two or three short sentences. Never change the recommendation above.",
    ]
    return "\n".join(lines)


# ------------------------------------------------------------------ Tavus client
def _env() -> dict[str, str]:
    return {
        "key": os.getenv("TAVUS_API_KEY", ""),
        "pal": os.getenv("TAVUS_PAL_ID") or os.getenv("TAVUS_PERSONA_ID", ""),
        "face": os.getenv("TAVUS_FACE_ID") or os.getenv("TAVUS_REPLICA_ID", ""),
        "base": os.getenv("TAVUS_API_BASE", "https://tavusapi.com").rstrip("/"),
    }


def configured() -> bool:
    e = _env()
    return bool(e["key"] and e["pal"])


def _post(path: str, body: dict | None = None) -> dict:
    e = _env()
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(
        f"{e['base']}{path}", data=data, method="POST",
        headers={"x-api-key": e["key"], "Content-Type": "application/json"},
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as res:
            raw = res.read()
            return json.loads(raw) if raw else {}
    except urllib.error.HTTPError as err:
        try:
            payload = json.loads(err.read() or b"{}")
        except ValueError:
            payload = {}
        message = str(payload.get("message") or payload.get("error") or f"Tavus error {err.code}")
        if err.code == 401:
            raise ServiceError(502, "tavus", "Tavus rejected the API key. Check TAVUS_API_KEY on the server.") from err
        if re.search("concurrent", message, re.I):
            raise ServiceError(429, "tavus_busy", "Dr Raj is busy in another conversation. Please try again in a minute.") from err
        raise ServiceError(502, "tavus", f"Tavus could not start the conversation: {message}") from err
    except (urllib.error.URLError, TimeoutError) as err:
        raise ServiceError(502, "tavus_unreachable", "Could not reach Tavus. Check the server's internet connection.") from err


def _require_config() -> None:
    if not configured():
        raise ServiceError(503, "not_configured", "Dr Raj is not set up on this server yet (TAVUS_API_KEY and TAVUS_PAL_ID).")


class DailyLimit:
    """Counts calls over a rolling 24 hours."""

    WINDOW = 24 * 60 * 60

    def __init__(self):
        self._starts: deque[float] = deque()
        self._lock = threading.Lock()

    def take(self) -> float:
        """Reserve one call, or raise 429. Returns a ticket for `give_back`."""
        now = time.monotonic()
        with self._lock:
            while self._starts and now - self._starts[0] >= self.WINDOW:
                self._starts.popleft()
            if len(self._starts) >= int(os.getenv("TAVUS_DAILY_LIMIT") or 20):
                raise ServiceError(429, "daily_limit", "Dr Raj has reached today's call limit. Please try again tomorrow.")
            self._starts.append(now)
        return now

    def give_back(self, ticket: float) -> None:
        with self._lock:
            if ticket in self._starts:
                self._starts.remove(ticket)


def start_conversation(req: ConversationRequest, limit: DailyLimit) -> Conversation:
    _require_config()
    ticket = limit.take()
    try:
        return _create_conversation(req)
    except ServiceError:
        limit.give_back(ticket)  # a call that never started costs nothing
        raise


def _create_conversation(req: ConversationRequest) -> Conversation:
    e = _env()
    body = {
        "pal_id": e["pal"],
        **({"face_id": e["face"]} if e["face"] else {}),
        "conversation_name": "RetinaProof result explainer",
        "conversational_context": context_text(req.facts, req.language),
        "custom_greeting": GREETING[req.language],
        "properties": {
            "max_call_duration": 300,  # a short explainer, not an open-ended consult
            "participant_left_timeout": 10,
            "participant_absent_timeout": 60,
            "enable_closed_captions": True,
            "languages": TAVUS_LANGUAGES[req.language],
        },
    }
    data = _post("/v2/conversations", body)
    if not isinstance(data.get("conversation_url"), str) or not isinstance(data.get("conversation_id"), str):
        raise ServiceError(502, "tavus", "Tavus returned no conversation URL.")
    return Conversation(conversation_id=data["conversation_id"], conversation_url=data["conversation_url"])


CONVERSATION_ID = re.compile(r"^[A-Za-z0-9_-]{4,64}$")


def end_conversation(conversation_id: str) -> None:
    _require_config()
    if not CONVERSATION_ID.match(conversation_id):
        raise ServiceError(400, "bad_id", "Invalid conversation id.")
    _post(f"/v2/conversations/{conversation_id}/end")
