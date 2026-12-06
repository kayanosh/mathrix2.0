import { NextRequest, NextResponse } from "next/server";
import { streamTtsAudio } from "@/lib/tts-cache";
import { allowRequest, requestClientKey } from "@/lib/rate-limit";
import { TTS_SPEED, TTS_VOICE } from "@/lib/tts-voice";
import { currentUsage, withUsage } from "@/lib/usage-context";

export const maxDuration = 60;

/**
 * POST /api/tts/stream   Body: { text }
 *
 * The tutor's voice for one sentence, sent as it is made, one JSON object per
 * line:
 *
 *   {"audio":"<base64 mp3>"}      a piece of the clip, to be played in order
 *   {"words":[0,240,610,…]}       when each word starts (ms), as far as known
 *   {"done":true,"voice":"…"}     the end
 *   {"error":"…"}                 it failed (the browser then uses its own voice)
 *
 * The first audio arrives before the sentence has finished being spoken, so
 * the tutor starts talking straight away; a sentence spoken before comes from
 * the cache in one piece. The word times let the whiteboard's highlight and
 * pen follow the voice word for word.
 */
async function handlePOST(req: NextRequest) {
  if (!allowRequest(`tts:${requestClientKey(req.headers)}`, 120, 60_000)) {
    return NextResponse.json(
      { error: "Too many narration requests" },
      { status: 429 },
    );
  }
  const { text } = (await req.json().catch(() => ({}))) as { text?: string };
  if (!text || typeof text !== "string" || text.length > 4096) {
    return NextResponse.json({ error: "Invalid text" }, { status: 400 });
  }

  const encoder = new TextEncoder();
  const events = streamTtsAudio(text, TTS_VOICE, TTS_SPEED);
  // The stream is read after this function returns, outside the request's
  // usage label, so each read puts it back for the calls it makes.
  const usage = currentUsage();
  const stream = new ReadableStream<Uint8Array>({
    pull: (controller) =>
      usage ? withUsage(usage, () => step(controller)) : step(controller),
    async cancel() {
      await events.return(undefined);
    },
  });

  async function step(controller: ReadableStreamDefaultController<Uint8Array>) {
    const send = (value: unknown) =>
      controller.enqueue(encoder.encode(`${JSON.stringify(value)}\n`));
    try {
      const { done, value: event } = await events.next();
      if (done) {
        controller.close();
        return;
      }
      if (event.type === "audio")
        send({ audio: event.data.toString("base64") });
      else if (event.type === "words") send({ words: event.words });
      else {
        send({ done: true, voice: event.spokenBy, cache: event.source });
        controller.close();
      }
    } catch (err) {
      console.error("[TTSStream]", err);
      send({ error: "TTS failed" });
      controller.close();
    }
  }

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
      // Stop proxies holding the stream back until it ends.
      "X-Accel-Buffering": "no",
    },
  });
}

/** Every AI call made for this request is logged against "tts" (lib/ai-call-log.ts). */
export function POST(req: NextRequest) {
  return withUsage({ feature: "tts" }, () => handlePOST(req));
}
