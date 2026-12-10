/* Server-only Tavus client. The API key is read from the server environment and is never
   sent to the browser. Env: TAVUS_API_KEY, TAVUS_PAL_ID (Dr Raj; legacy TAVUS_PERSONA_ID),
   optional TAVUS_FACE_ID (legacy TAVUS_REPLICA_ID) and TAVUS_API_BASE (tests). */
const env = () => ({
  key: process.env.TAVUS_API_KEY ?? "",
  pal: process.env.TAVUS_PAL_ID ?? process.env.TAVUS_PERSONA_ID ?? "",
  face: process.env.TAVUS_FACE_ID ?? process.env.TAVUS_REPLICA_ID ?? "",
  base: (process.env.TAVUS_API_BASE ?? "https://tavusapi.com").replace(/\/$/, ""),
});

export const tavusConfigured = () => { const e = env(); return !!e.key && !!e.pal; };

export class TavusError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

async function call(path: string, body?: unknown) {
  const e = env();
  const res = await fetch(`${e.base}${path}`, {
    method: "POST",
    headers: { "x-api-key": e.key, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const msg = String(data.message ?? data.error ?? `Tavus error ${res.status}`);
    if (res.status === 401) throw new TavusError(502, "Tavus rejected the API key. Check TAVUS_API_KEY on the server.");
    if (/concurrent/i.test(msg)) throw new TavusError(429, "Dr Raj is busy in another conversation. Please try again in a minute.");
    throw new TavusError(502, `Tavus could not start the conversation: ${msg}`);
  }
  return data;
}

export async function createConversation(opts: { context: string; greeting: string; languages: string[] }) {
  const e = env();
  const data = await call("/v2/conversations", {
    pal_id: e.pal,
    ...(e.face ? { face_id: e.face } : {}),
    conversation_name: "RetinaProof result explainer",
    conversational_context: opts.context,
    custom_greeting: opts.greeting,
    properties: {
      max_call_duration: 300, // a short explainer, not an open-ended consult
      participant_left_timeout: 10,
      participant_absent_timeout: 60,
      enable_closed_captions: true,
      languages: opts.languages,
    },
  });
  const url = typeof data.conversation_url === "string" ? data.conversation_url : null;
  const id = typeof data.conversation_id === "string" ? data.conversation_id : null;
  if (!url || !id) throw new TavusError(502, "Tavus returned no conversation URL.");
  return { conversation_id: id, conversation_url: url };
}

export async function endConversation(id: string) {
  await call(`/v2/conversations/${encodeURIComponent(id)}/end`);
}
