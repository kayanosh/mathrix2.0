"use client";

import { forVoice } from "@/lib/speech-text";

import { useCallback, useEffect, useRef } from "react";
import { JsonObjectSplitter, wordAtTime } from "@/lib/speech-timing";
import {
  countWords,
  wordIndexAtProgress,
  wordIndexAtProgressWithSegments,
  type TranscriptSegment,
} from "@/components/whiteboard/tutor/SpeechHighlighter";

/**
 * One sentence of narration, shared by the prefetch and the playback: the
 * pieces of audio received so far, when each word starts (from the voice),
 * and whether it has finished. A sentence is fetched once; whoever asks for
 * it while it is still arriving joins it rather than fetching it again.
 */
interface Clip {
  chunks: Uint8Array[];
  /** The whole clip, when it came in one piece rather than streamed. */
  blob?: Blob;
  /** Start time (ms) of each word, from the voice. Null when it gives none. */
  words: number[] | null;
  done: boolean;
  failed: boolean;
  listeners: Set<() => void>;
  ready: Promise<Clip>;
}

const clips = new Map<string, Clip>();
const MAX_CLIPS = 100;

/**
 * The pen glides to a new place in about a third of a second, so the word
 * it follows is taken this much early: it arrives as the word is said.
 */
const POINTER_LEAD_MS = 120;

function base64ToBytes(b64: string): Uint8Array {
  const raw = atob(b64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

function openClip(text: string): Clip {
  const existing = clips.get(text);
  if (existing && !existing.failed) return existing;

  let finish!: (clip: Clip) => void;
  let fail!: (err: Error) => void;
  const clip: Clip = {
    chunks: [],
    words: null,
    done: false,
    failed: false,
    listeners: new Set(),
    ready: new Promise<Clip>((resolve, reject) => {
      finish = resolve;
      fail = reject;
    }),
  };
  // Nobody may be waiting yet; a failure is still handled by whoever asks.
  clip.ready.catch(() => {});
  const notify = () => clip.listeners.forEach((listener) => listener());

  if (clips.size >= MAX_CLIPS) {
    for (const [key, old] of clips) {
      if (old.done || old.failed) {
        clips.delete(key);
        break;
      }
    }
  }
  clips.set(text, clip);

  void (async () => {
    try {
      const res = await fetch("/api/tts/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: forVoice(text) }),
      });
      if (!res.ok) throw new Error(`narration answered ${res.status}`);
      const reader = res.body?.getReader?.();
      if (!reader) {
        // No streaming body (an old browser, or a test): take it whole.
        clip.blob = await res.blob();
      } else {
        const decoder = new TextDecoder();
        const splitter = new JsonObjectSplitter();
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          for (const message of splitter.push(decoder.decode(value, { stream: true })) as Array<{
            audio?: string;
            words?: number[];
            error?: string;
          }>) {
            if (message.error) throw new Error(message.error);
            if (message.audio) clip.chunks.push(base64ToBytes(message.audio));
            if (Array.isArray(message.words)) clip.words = message.words;
            notify();
          }
        }
      }
      if (clip.chunks.length === 0 && !clip.blob) throw new Error("no audio");
      clip.done = true;
      notify();
      finish(clip);
    } catch (err) {
      clip.failed = true;
      notify();
      fail(err as Error);
    }
  })();
  return clip;
}

/** Whether this browser can play a clip while it is still arriving. */
function canStreamAudio(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.MediaSource !== "undefined" &&
    window.MediaSource.isTypeSupported("audio/mpeg")
  );
}

// DEF-002: per-sentence timestamps from a transcription, for clips whose
// voice reports no word times of its own (the OpenAI voice, older clips).
const segmentsCache = new Map<string, TranscriptSegment[]>();
const pendingSegments = new Map<string, Promise<TranscriptSegment[]>>();

/**
 * How fast the voice plays at the "1×" setting, as a fraction of its natural
 * speed. It is the voice's own speed: Brady J, the ElevenLabs voice, is
 * recorded at a tutor's pace and sounded dragged when slowed.
 *
 * It was 0.92 for the OpenAI voice, which speaks quickly. That voice is now
 * only the fallback, so it too plays at its natural speed. One clip is fetched
 * per sentence; the speed button multiplies this, so 1.5× and 2× reuse the
 * same clip instead of fetching new ones.
 */
export const NARRATION_PACE = 1;

/** The playback rate for a speed setting (0.75, 1, 1.5, 2). */
export function narrationPlaybackRate(rate: number): number {
  const wanted = (Number.isFinite(rate) && rate > 0 ? rate : 1) * NARRATION_PACE;
  return Math.min(4, Math.max(0.5, wanted));
}

/**
 * The tutor's voice: streamed as it is made, with each word's real start time
 * from the voice, so the caption highlight and the pen follow it word for
 * word. Falls back to the browser's own voice when the cloud voice fails, and
 * fetches the next sentence ahead of time.
 */
export function useWhiteboardSpeech() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const blobUrlRef = useRef<string | null>(null);
  const progressTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const fallbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const generationRef = useRef(0);

  const getAudio = useCallback((): HTMLAudioElement => {
    if (!audioRef.current) audioRef.current = new Audio();
    return audioRef.current;
  }, []);

  const clearProgress = useCallback(() => {
    if (progressTimer.current) {
      clearInterval(progressTimer.current);
      progressTimer.current = null;
    }
    if (fallbackTimer.current) {
      clearTimeout(fallbackTimer.current);
      fallbackTimer.current = null;
    }
  }, []);

  // The clip being played, so a cancel can stop listening for its pieces.
  const listeningTo = useRef<{ clip: Clip; listener: () => void } | null>(null);

  const stopListening = useCallback(() => {
    if (listeningTo.current) {
      listeningTo.current.clip.listeners.delete(listeningTo.current.listener);
      listeningTo.current = null;
    }
  }, []);

  /** Report the spoken word every 50 ms, from `indexAt(elapsed ms)`. */
  const startWordProgress = useCallback(
    (
      generation: number,
      onWord: (idx: number) => void,
      getElapsedMs: () => number,
      indexAt: (elapsedMs: number) => number,
      stopAfterMs = Infinity,
    ) => {
      clearProgress();
      progressTimer.current = setInterval(() => {
        if (generation !== generationRef.current) {
          clearProgress();
          return;
        }
        const elapsed = getElapsedMs();
        onWord(indexAt(elapsed));
        if (elapsed >= stopAfterMs) clearProgress();
      }, 50);
    },
    [clearProgress],
  );

  const loadTiming = useCallback(async (text: string) => {
    const key = text;
    const cached = segmentsCache.get(key);
    if (cached) return cached;

    const existing = pendingSegments.get(key);
    if (existing) return existing;

    const request = fetch("/api/tts-timing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: forVoice(text) }),
    })
      .then(async (res) => {
        if (!res.ok) return [];
        const data = (await res.json()) as { segments?: TranscriptSegment[]; words?: number[] };
        // A clip with word times answers with those instead; keep them on the clip.
        if (Array.isArray(data.words)) {
          const clip = clips.get(key);
          if (clip) clip.words = data.words;
        }
        const segments = data.segments || [];
        segmentsCache.set(key, segments);
        return segments;
      })
      .catch(() => [])
      .finally(() => pendingSegments.delete(key));

    pendingSegments.set(key, request);
    return request;
  }, []);

  const prepare = useCallback(async (text: string): Promise<void> => {
    if (!text.trim()) return;
    // Fetch it now, while the pupil is watching the pen write, so it can
    // start the moment it is needed. Failures are handled when it is spoken.
    openClip(text);
  }, []);

  const speakBrowser = useCallback(
    (
      text: string,
      rate: number,
      generation: number,
      onEnd: () => void,
      onWord: (idx: number) => void,
    ) => {
      const finish = () => {
        if (generation !== generationRef.current) return;
        clearProgress();
        onEnd();
      };

      if (typeof window === "undefined" || !window.speechSynthesis) {
        const durationMs = Math.max(1200, countWords(text) * 280) / rate;
        const start = performance.now();
        startWordProgress(generation, onWord, () => performance.now() - start, (t) => wordIndexAtProgress(text, t, durationMs), durationMs);
        fallbackTimer.current = setTimeout(finish, durationMs);
        return;
      }

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(forVoice(text));
      utterance.rate = Math.min(2, Math.max(0.5, rate * 0.85));
      utterance.pitch = 0.85;
      utterance.volume = 1;

      const estimatedMs = Math.max(1400, countWords(text) * 320) / rate;
      const started = performance.now();
      startWordProgress(generation, onWord, () => performance.now() - started, (t) => wordIndexAtProgress(text, t, estimatedMs), estimatedMs);
      utterance.onend = finish;
      utterance.onerror = finish;
      utterance.onboundary = (event) => {
        if (
          generation === generationRef.current &&
          event.name === "word" &&
          typeof event.charIndex === "number"
        ) {
          const before = text.slice(0, event.charIndex);
          onWord(
            countWords(before) -
              (before.endsWith(" ") || before.length === 0 ? 0 : 1),
          );
        }
      };

      const start = () => {
        if (generation !== generationRef.current) return;
        const voices = window.speechSynthesis.getVoices();
        const voice =
          voices.find((item) => item.name === "Daniel (Premium)") ||
          voices.find((item) => item.name.includes("Google UK English Male")) ||
          voices.find((item) => item.lang === "en-GB") ||
          voices.find((item) => item.lang.startsWith("en"));
        if (voice) utterance.voice = voice;
        window.speechSynthesis.speak(utterance);
      };

      if (window.speechSynthesis.getVoices().length > 0) start();
      else window.speechSynthesis.onvoiceschanged = start;
    },
    [clearProgress, startWordProgress],
  );

  const speak = useCallback(
    (
      text: string,
      rate: number,
      onEnd: () => void,
      onWord: (idx: number) => void,
    ) => {
      const generation = ++generationRef.current;
      stopListening();
      const clip = openClip(text);
      const audio = getAudio();
      audio.pause();

      // Which word is being said: from the voice's own word times when it
      // gave them (exact), else from a transcription's sentence times, else
      // spread evenly over the clip.
      let segments: TranscriptSegment[] | null = null;
      const estimateMs = () =>
        Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration * 1000 : Math.max(1400, countWords(text) * 330);
      const indexAt = (elapsed: number) =>
        clip.words
          ? wordAtTime(clip.words, elapsed, POINTER_LEAD_MS)
          : segments
            ? wordIndexAtProgressWithSegments(text, elapsed, estimateMs(), segments)
            : wordIndexAtProgress(text, elapsed, estimateMs());

      const begin = async () => {
        // Both in the clip's own time, which is what audio.currentTime
        // reports whatever the playback rate.
        const getElapsedMs = () => audio.currentTime * 1000;
        startWordProgress(generation, onWord, getElapsedMs, indexAt);
        if (!clip.words) {
          void clip.ready.then(() => {
            if (generation !== generationRef.current || clip.words) return;
            void loadTiming(text).then((found) => {
              if (generation === generationRef.current && found.length) segments = found;
            });
          });
        }
        audio.onended = () => {
          if (generation !== generationRef.current) return;
          clearProgress();
          stopListening();
          onEnd();
        };
        audio.onerror = () => {
          if (generation !== generationRef.current) return;
          clearProgress();
          stopListening();
          onEnd();
        };
        // The pace is set on the one clip, rather than by fetching a
        // different clip per speed. A new source resets it, so it is set
        // after the source and again as the default.
        const playbackRate = narrationPlaybackRate(rate);
        audio.defaultPlaybackRate = playbackRate;
        audio.playbackRate = playbackRate;
        audio.preservesPitch = true;
        await audio.play();
      };

      void (async () => {
        try {
          if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current);
          blobUrlRef.current = null;

          if (!clip.done && !clip.blob && canStreamAudio()) {
            // Play it while it arrives: the first words are heard as soon as
            // the voice has said them, not when the sentence is finished.
            const source = new MediaSource();
            const url = URL.createObjectURL(source);
            blobUrlRef.current = url;
            audio.src = url;
            await new Promise<void>((resolve) => source.addEventListener("sourceopen", () => resolve(), { once: true }));
            if (generation !== generationRef.current) return;
            const buffer = source.addSourceBuffer("audio/mpeg");
            buffer.mode = "sequence";
            let fed = 0;
            let closed = false;
            let started = false;
            const feed = () => {
              if (generation !== generationRef.current || closed || source.readyState !== "open" || buffer.updating) return;
              if (fed < clip.chunks.length) {
                const pending = clip.chunks.slice(fed);
                fed = clip.chunks.length;
                const joined = new Uint8Array(pending.reduce((n, c) => n + c.length, 0));
                let at = 0;
                for (const c of pending) {
                  joined.set(c, at);
                  at += c.length;
                }
                buffer.appendBuffer(joined);
                return;
              }
              if (clip.done || clip.failed) {
                closed = true;
                try {
                  source.endOfStream();
                } catch {
                  /* already ended */
                }
              }
            };
            buffer.addEventListener("updateend", () => {
              feed();
              if (!started && generation === generationRef.current) {
                started = true;
                void begin().catch(() => {
                  if (generation === generationRef.current) speakBrowser(text, rate, generation, onEnd, onWord);
                });
              }
            });
            const listener = () => {
              feed();
              // It failed before a word was heard: the browser's voice instead.
              if (clip.failed && fed === 0 && generation === generationRef.current) {
                stopListening();
                speakBrowser(text, rate, generation, onEnd, onWord);
              }
            };
            clip.listeners.add(listener);
            listeningTo.current = { clip, listener };
            listener();
            return;
          }

          await clip.ready;
          if (generation !== generationRef.current) return;
          const url = URL.createObjectURL(clip.blob ?? new Blob(clip.chunks as BlobPart[], { type: "audio/mpeg" }));
          blobUrlRef.current = url;
          audio.src = url;
          await new Promise<void>((resolve) => {
            if (audio.readyState >= 1) return resolve();
            const done = () => {
              audio.removeEventListener("loadedmetadata", done);
              clearTimeout(timer);
              resolve();
            };
            const timer = setTimeout(done, 1500);
            audio.addEventListener("loadedmetadata", done);
          });
          if (generation !== generationRef.current) return;
          await begin();
        } catch {
          if (generation !== generationRef.current) return;
          speakBrowser(text, rate, generation, onEnd, onWord);
        }
      })();
    },
    [clearProgress, getAudio, loadTiming, speakBrowser, startWordProgress, stopListening],
  );

  const cancel = useCallback(() => {
    generationRef.current += 1;
    clearProgress();
    stopListening();
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.onended = null;
      audio.onerror = null;
    }
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      window.speechSynthesis.onvoiceschanged = null;
    }
  }, [clearProgress, stopListening]);

  useEffect(
    () => () => {
      cancel();
      if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current);
    },
    [cancel],
  );

  return { speak, prepare, cancel };
}
