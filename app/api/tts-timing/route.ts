import { NextRequest, NextResponse } from "next/server";
import { getOpenAI } from "@/lib/openai";
import {
  getOrGenerateTtsAudio,
  lookupTtsSegments,
  writeTtsSegments,
  writeTtsWordTimes,
  type CachedTtsSegment,
} from "@/lib/tts-cache";
import { allowRequest, requestClientKey } from "@/lib/rate-limit";
import { TTS_SPEED, TTS_VOICE } from "@/lib/tts-voice";
import { withUsage } from "@/lib/usage-context";
import { wordTimesFromTranscript } from "@/lib/speech-timing";

/**
 * POST /api/tts-timing — real per-sentence timestamps for a narration clip
 * (DEF-002). Reuses the same cached/generated audio as /api/tts (never a
 * second OpenAI TTS call for the same text+voice+speed) and transcribes it
 * once via Whisper, caching the result alongside the audio.
 *
 * Word-level timestamps are deliberately not requested or used — verified
 * unreliable for comma-formatted numbers ("62,403" transcribes as two words,
 * desynchronising every following index). Sentence/segment boundaries are
 * robust to that; see MATHRIX_DEFECT_REGISTER.csv DEF-002.
 */
async function handlePOST(req: NextRequest) {
  try {
    if (!allowRequest(`tts-timing:${requestClientKey(req.headers)}`, 120, 60_000)) {
      return NextResponse.json({ error: "Too many narration requests" }, { status: 429 });
    }
    const { text } = (await req.json()) as { text?: string };

    if (!text || typeof text !== "string" || text.length > 4096) {
      return NextResponse.json({ error: "Invalid text" }, { status: 400 });
    }

    // Must ask for exactly the clip /api/tts serves, or these are timings for
    // different audio.
    const { buffer, hash, words } = await getOrGenerateTtsAudio(text, TTS_VOICE, TTS_SPEED);

    // The voice reported when each word starts: exact, so nothing to transcribe.
    if (words) return NextResponse.json({ words, cached: true });

    // A clip timed before word times were kept has sentence times only. They
    // are still sent, and its word times are worked out below and kept.
    const cachedSegments = await lookupTtsSegments(hash);

    const transcription = await getOpenAI().audio.transcriptions.create({
      file: new File([new Uint8Array(buffer)], "narration.mp3", { type: "audio/mpeg" }),
      model: "whisper-1",
      response_format: "verbose_json",
      timestamp_granularities: ["word", "segment"],
    });

    // Word times from the transcription, matched to the text in order: a
    // number heard in pieces ("62,403" as "62" and "403") no longer throws
    // every later word out of step, which is why they were not used before.
    const heard = (transcription.words || []).map((w) => ({ word: w.word, start: w.start }));
    if (heard.length > 0) {
      const wordTimes = wordTimesFromTranscript(text, heard);
      writeTtsWordTimes(hash, wordTimes).catch((err) =>
        console.warn("[TTSTiming] Word time write failed:", (err as Error).message),
      );
      return NextResponse.json({ words: wordTimes, cached: false });
    }

    if (cachedSegments) return NextResponse.json({ segments: cachedSegments, cached: true });
    const segments: CachedTtsSegment[] = (transcription.segments || []).map((s) => ({
      text: s.text.trim(),
      start: s.start,
      end: s.end,
    }));

    writeTtsSegments(hash, segments).catch((err) =>
      console.warn("[TTSTiming] Segment cache write failed:", (err as Error).message),
    );

    return NextResponse.json({ segments, cached: false });
  } catch (err) {
    console.error("[TTSTiming]", err);
    // Fail soft: the client falls back to whole-clip linear estimation when
    // this endpoint errors, same as when segments are simply absent.
    return NextResponse.json({ segments: [] }, { status: 200 });
  }
}

/** Every AI call made for this request is logged against "tts" (lib/ai-call-log.ts). */
export function POST(req: NextRequest) {
  return withUsage({ feature: "tts" }, () => handlePOST(req));
}
