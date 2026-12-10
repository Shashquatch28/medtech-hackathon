/* POST: start a "Talk to Dr Raj" conversation. GET: is Dr Raj configured on this server?
   Only de-identified result facts are accepted (validated by parseFacts) and forwarded. */
import { GREETING, TAVUS_LANGUAGES, contextText, isExplainerLanguage, parseFacts } from "@/lib/explainer";
import { TavusError, createConversation, tavusConfigured } from "@/lib/server/tavus";

export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({ configured: tavusConfigured() });
}

export async function POST(req: Request) {
  if (!tavusConfigured())
    return Response.json({ error: "not_configured", message: "Dr Raj is not set up on this server yet (TAVUS_API_KEY and TAVUS_PAL_ID)." }, { status: 503 });
  const raw = await req.text();
  if (raw.length > 8000) return Response.json({ error: "too_large" }, { status: 413 });
  let body: { facts?: unknown; language?: unknown };
  try { body = JSON.parse(raw); } catch { return Response.json({ error: "bad_json" }, { status: 400 }); }
  const facts = parseFacts(body.facts);
  if (!facts || !isExplainerLanguage(body.language)) return Response.json({ error: "bad_request", message: "Invalid result facts or language." }, { status: 400 });
  try {
    const conv = await createConversation({ context: contextText(facts, body.language), greeting: GREETING[body.language], languages: TAVUS_LANGUAGES[body.language] });
    return Response.json(conv);
  } catch (e) {
    const status = e instanceof TavusError ? e.status : 502;
    const message = e instanceof TavusError ? e.message : "Could not reach Tavus. Check the server's internet connection.";
    return Response.json({ error: "tavus", message }, { status });
  }
}
