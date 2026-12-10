/* POST: end a Dr Raj conversation (called when the dialog closes). */
import { TavusError, endConversation, tavusConfigured } from "@/lib/server/tavus";

export const dynamic = "force-dynamic";

export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!tavusConfigured()) return Response.json({ error: "not_configured" }, { status: 503 });
  if (!/^[A-Za-z0-9_-]{4,64}$/.test(id)) return Response.json({ error: "bad_id" }, { status: 400 });
  try {
    await endConversation(id);
    return Response.json({ ended: true });
  } catch (e) {
    return Response.json({ error: "tavus", message: e instanceof TavusError ? e.message : "Could not reach Tavus." }, { status: 502 });
  }
}
