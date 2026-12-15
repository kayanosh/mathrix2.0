"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { historyForRequest, loadConversation, saveConversation } from "@/lib/chat-memory";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, User, Sparkles, RotateCcw, ArrowUp, ImagePlus, X, Camera, Mic, ArrowRight, ArrowLeft, LogOut, CreditCard, GraduationCap, Menu, Sigma, Gauge } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { ChatMessage, TutorResponse, ExamLevel, ExamBoard } from "@/types";
import type { WhiteboardResponse } from "@/types/whiteboard";
import EquationChain from "./EquationChain";
import WhiteboardRenderer from "./whiteboard/WhiteboardRenderer";
import WhiteboardTutor from "./WhiteboardTutor";
import TeacherPointer from "./whiteboard/tutor/TeacherPointer";
import InlineMath from "./InlineMath";
import NotificationBell from "@/components/NotificationBell";
import AuthModal from "./AuthModal";
import PaywallModal from "./PaywallModal";
import PricingModal from "./PricingModal";
import { createClient } from "@/lib/supabase/client";
import type { User as SupabaseUser } from "@supabase/supabase-js";
import TierSelector from "./TierSelector";
import SkillMap from "./SkillMap";
import { recordSkillAttempt } from "@/lib/skills";
import { COMPANY } from "@/lib/company";
import {
  isPdfFile,
  fileToDataUrl,
  compressImageDataUrl,
  pdfFileToImageDataUrls,
  MAX_IMAGE_BYTES,
  MAX_PDF_BYTES,
} from "@/lib/file-input";
import { wrapLatexForSend } from "@/lib/latex-input";
import { useSpeechRecognition } from "@/lib/hooks/useSpeechRecognition";
import { answerView, failureMessage, TEACHER_NAME, type AnswerKind } from "@/lib/answer-view";
import TeachCard from "./whiteboard/TeachCard";
import { PLANS, planOf, type PlanId } from "@/lib/plans";
import AdminLink from "@/components/AdminLink";

const ANON_PROMPT_KEY = "mathrix_anon_prompts";

/* ─────────────────────────────────────────────────────── */
/*  Intro slides — matches mathrix.co.uk boot animation   */
/* ─────────────────────────────────────────────────────── */
const INTRO_SLIDES = [
  {
    title: "Welcome to Mathrix",
    sub: "GCSE Maths, explained one step at a time.",
  },
  {
    title: "Ask any question",
    sub: "Type it, say it, or take a photo of it.\nNumber, Algebra, Geometry, Ratio and Statistics, Foundation and Higher.",
  },
];

function IntroOverlay({ onDone }: { onDone: () => void }) {
  const [slide, setSlide] = useState(0);

  const next = () => {
    if (slide < INTRO_SLIDES.length - 1) setSlide(slide + 1);
    else onDone();
  };

  const current = INTRO_SLIDES[slide];

  return (
    <motion.div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-white"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
    >
      {/* Subtle radial glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: "radial-gradient(ellipse at 50% 40%, rgba(16,185,129,0.06) 0%, transparent 70%)",
        }}
      />

      <AnimatePresence mode="wait">
        <motion.div
          key={slide}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -24 }}
          transition={{ duration: 0.45 }}
          className="flex flex-col items-center text-center z-10 px-6"
        >
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-3">{current.title}</h1>
          <p className="text-gray-500 text-base sm:text-lg max-w-md whitespace-pre-line leading-relaxed">
            {current.sub}
          </p>
        </motion.div>
      </AnimatePresence>

      {/* Buttons */}
      <div className="absolute bottom-12 flex items-center gap-4 z-10">
        <button
          onClick={next}
          className="px-8 py-3 rounded-full font-semibold text-sm text-white transition-all hover:scale-105 active:scale-95"
          style={{
            background: "linear-gradient(135deg, #059669, #10b981)",
            boxShadow: "0 4px 24px rgba(5,150,105,0.25)",
          }}
        >
          {slide < INTRO_SLIDES.length - 1 ? "Next" : "Get Started"}
        </button>
        <button
          onClick={onDone}
          className="px-6 py-3 rounded-full text-sm text-gray-400 hover:text-gray-600 transition-colors"
        >
          Skip intro
        </button>
      </div>
    </motion.div>
  );
}

/* ─────────────────────────────────────────────────────── */
/*  Main ChatInterface                                     */
/* ─────────────────────────────────────────────────────── */
/** A destination on the row under the bar: a button, not bare words. */
const NAV_BUTTON_SHAPE =
  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border bg-white text-sm font-medium transition-colors whitespace-nowrap";
const NAV_BUTTON = `${NAV_BUTTON_SHAPE} border-gray-200 text-gray-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700`;
const NAV_BUTTON_ADMIN = `${NAV_BUTTON_SHAPE} border-indigo-200 font-semibold text-indigo-700 hover:bg-indigo-50`;
const NAV_BUTTON_LIVE = `${NAV_BUTTON_SHAPE} border-red-200 text-red-600 hover:bg-red-50`;

export default function ChatInterface() {
  // Keep the server and first client render identical. Browser storage is read
  // only after hydration so the optional intro cannot cause a hydration crash.
  const [showIntro, setShowIntro] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [level, setLevel] = useState<ExamLevel>(() =>
    (typeof window !== "undefined" && (localStorage.getItem("mathrix_tier") as ExamLevel)) || "GCSE"
  );
  const [examBoard, setExamBoard] = useState<ExamBoard>(() => {
    if (typeof window === "undefined") return "AQA";
    const params = new URLSearchParams(window.location.search);
    return (params.get("examBoard") as ExamBoard) || "AQA";
  });
  const [selectedSubject] = useState("");
  const [whiteboardData, setWhiteboardData] = useState<WhiteboardResponse | null>(null);
  const [whiteboardResponses, setWhiteboardResponses] = useState<Map<string, WhiteboardResponse>>(new Map());
  // Answers that arrived while the page was open: these are written out on the
  // paper with the pen. Answers brought back from an earlier visit are shown
  // already written.
  const writeOut = useRef<Set<string>>(new Set());

  // The conversation survives a reload (lib/chat-memory.ts). It is read after
  // hydration, like the other browser storage here, and nothing is written
  // until that read has happened — otherwise the empty first render would
  // erase what was saved.
  //
  // "Restored" is state, not a ref, so that it changes in the same render as
  // the restored messages arrive. A ref flips at once, and the save below would
  // then run against the still-empty first render and wipe the saved chat.
  const [conversationRestored, setConversationRestored] = useState(false);
  useEffect(() => {
    const saved = loadConversation();
    if (saved) {
      setMessages((current) => (current.length === 0 ? saved.messages : current));
      setWhiteboardResponses((current) => (current.size === 0 ? saved.whiteboards : current));
    }
    setConversationRestored(true);
  }, []);
  useEffect(() => {
    if (!conversationRestored) return;
    saveConversation(messages, whiteboardResponses);
  }, [conversationRestored, messages, whiteboardResponses]);
  const [pendingImage, setPendingImage] = useState<string | null>(null);
  const [pendingExtraPages, setPendingExtraPages] = useState<string[]>([]);
  const [hintMode, setHintMode] = useState(false);
  const [teachMode, setTeachMode] = useState(false);
  const [latexMode, setLatexMode] = useState(false);
  const [fileBusy, setFileBusy] = useState(false);
  const [showSkillMap, setShowSkillMap] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  // Auth + usage state
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [subscriptionStatus, setSubscriptionStatus] = useState<string>("free");
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showPaywall, setShowPaywall] = useState(false);
  const [promptsUsed, setPromptsUsed] = useState(0);
  // Today's limit from the server. Null: no limit (Unlimited).
  const [promptsLimit, setPromptsLimit] = useState<number | null>(PLANS.free.dailyPrompts);
  // Unlimited's fair-use cap (lib/plans.ts): the most it allows in a day.
  const [fairUseCap, setFairUseCap] = useState<number | null>(null);
  const plan = planOf(subscriptionStatus);
  // Set when the plan comes from a school's licence: there is no subscription to manage.
  const [schoolName, setSchoolName] = useState<string | null>(null);
  const [pendingSendText, setPendingSendText] = useState<string | undefined>();
  const [showPricing, setShowPricing] = useState(false);

  useEffect(() => {
    setShowIntro(!localStorage.getItem("mathrix_intro_seen"));
  }, []);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [fromPractice, setFromPractice] = useState(false);
  const autoSendFired = useRef(false);

  const supabase = createClient();

  const isHero = messages.length === 0 && !loading;

  const [activatingPro, setActivatingPro] = useState(false);

  // Read URL params: tier, examBoard, q, autoSend, fromPractice, upgraded
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const urlTier = params.get("tier");
    if (urlTier && (urlTier === "foundation" || urlTier === "higher")) {
      localStorage.setItem("mathrix_gcse_tier", urlTier);
    }
    // ?level=A-Level (from the A-level pages) opens the tutor at that level.
    const urlLevel = params.get("level");
    if (urlLevel === "A-Level" || urlLevel === "GCSE") {
      setLevel(urlLevel as ExamLevel);
      localStorage.setItem("mathrix_tier", urlLevel);
    }
    const urlBoard = params.get("examBoard");
    if (urlBoard && ["AQA", "Edexcel", "OCR"].includes(urlBoard)) {
      setExamBoard(urlBoard as ExamBoard);
    }
    if (params.get("fromPractice") === "true") {
      setFromPractice(true);
    }
    // Pre-fill input from ?q= param
    const urlQ = params.get("q");
    if (urlQ) {
      setInput(urlQ);
    }
    // Back from Stripe checkout (?upgraded=plus or unlimited; "true" from the
    // old checkout). Wait for the webhook to save the plan, then show it.
    const upgraded = params.get("upgraded");
    if (upgraded) {
      const clean = new URL(window.location.href);
      clean.searchParams.delete("upgraded");
      window.history.replaceState({}, "", clean.pathname + clean.search);

      setActivatingPro(true);
      let attempts = 0;
      const maxAttempts = 10;
      const poll = setInterval(async () => {
        attempts++;
        try {
          const res = await fetch("/api/usage");
          if (res.ok) {
            const data = await res.json();
            const arrived = upgraded === "plus" || upgraded === "unlimited" ? data.plan === upgraded : data.plan !== "free";
            if (arrived) {
              applyUsage(data);
              setShowPaywall(false);
              setActivatingPro(false);
              clearInterval(poll);
              return;
            }
          }
        } catch { /* ignore */ }
        if (attempts >= maxAttempts) {
          // Webhook may have already processed — do a final fetch
          setActivatingPro(false);
          clearInterval(poll);
          fetchUsage();
        }
      }, 2000);
    }
  }, []);

  // Auto-send when ?autoSend=true and ?q= are present (e.g. from Practice Hub "Need Help")
  useEffect(() => {
    if (typeof window === "undefined" || autoSendFired.current) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("autoSend") === "true" && params.get("q")) {
      autoSendFired.current = true;
      // Small delay to let state settle after mount
      setTimeout(() => sendMessage(params.get("q")!), 400);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Who is signed in, for the page. The first event (INITIAL_SESSION) comes
  // from the saved session. This used to check with the server as well, and
  // when that check failed for a moment (a laptop waking up, a train tunnel)
  // the page showed "Sign in" to someone who was still signed in. Only a real
  // sign-out, or no session at all, now shows them as signed out.
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session?.user) {
        setUser(session.user);
        if (event !== "TOKEN_REFRESHED") fetchUsage();
      } else if (event === "SIGNED_OUT" || event === "INITIAL_SESSION") {
        setUser(null);
      }
    });

    return () => subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Listen for "Try a similar problem" events from WhiteboardRenderer
  useEffect(() => {
    const handler = async (e: Event) => {
      const { topic } = (e as CustomEvent<{ topic?: string }>).detail;
      // Writing a question needs a signed-in pupil. For anyone else the box is
      // filled with the request instead, so the button never does nothing.
      const askForOne = () => {
        setInput(`Give me a practice question on ${topic || "this topic"}, and let me try it before you show the answer.`);
        setTimeout(() => inputRef.current?.focus(), 50);
      };
      try {
        const res = await fetch("/api/generate-practice", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ topic: topic || "mixed maths", tier: level }),
        });
        if (!res.ok) return askForOne();
        const { question } = await res.json() as { question: string };
        if (!question) return askForOne();
        setInput(question);
        setTimeout(() => inputRef.current?.focus(), 50);
      } catch {
        askForOne();
      }
    };
    window.addEventListener("mathrix:practice", handler);
    return () => window.removeEventListener("mathrix:practice", handler);
  }, [level]);

  function applyUsage(data: {
    promptsUsed?: number;
    promptsLimit?: number | null;
    fairUseCap?: number | null;
    subscriptionStatus?: string;
    school?: { name: string } | null;
  }) {
    setSchoolName(data.school?.name ?? null);
    setPromptsUsed(data.promptsUsed ?? 0);
    setSubscriptionStatus(data.subscriptionStatus ?? "free");
    const fallback = planOf(data.subscriptionStatus).dailyPrompts;
    setPromptsLimit(data.promptsLimit === undefined ? fallback : data.promptsLimit);
    setFairUseCap(data.fairUseCap ?? null);
  }

  const fetchUsage = async () => {
    try {
      const res = await fetch("/api/usage", { cache: "no-store" });
      if (res.ok) applyUsage(await res.json());
    } catch { /* ignore */ }
  };

  /** A paying person moved plan from the pricing screen: show the new one now. */
  const onPlanSwitched = (_next: PlanId) => {
    setShowPricing(false);
    setShowPaywall(false);
    fetchUsage();
  };

  const getAnonPromptCount = (): number => {
    try {
      const stored = localStorage.getItem(ANON_PROMPT_KEY);
      if (!stored) return 0;
      const parsed = JSON.parse(stored);
      const today = new Date().toISOString().split("T")[0];
      if (parsed.date !== today) return 0;
      return parsed.count || 0;
    } catch { return 0; }
  };

  const incrementAnonPromptCount = () => {
    const today = new Date().toISOString().split("T")[0];
    const current = getAnonPromptCount();
    localStorage.setItem(ANON_PROMPT_KEY, JSON.stringify({ date: today, count: current + 1 }));
  };

  /**
   * Handle a selected file — photo/camera image OR a PDF question sheet.
   * PDFs are rasterised (page 1) into an image so they flow through the same
   * vision pipeline. Everything ends up as a compressed JPEG data URI.
   */
  const handleImageSelect = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    try {
      if (isPdfFile(file)) {
        if (file.size > MAX_PDF_BYTES) {
          alert("PDF must be under 20 MB");
          return;
        }
        setFileBusy(true);
        const { dataUrls, pageCount } = await pdfFileToImageDataUrls(file);
        const compressed = await Promise.all(
          dataUrls.map((d) => compressImageDataUrl(d, 1600, 0.85)),
        );
        setPendingImage(compressed[0] ?? null);
        setPendingExtraPages(compressed.slice(1));
        if (pageCount > compressed.length) {
          setInput((prev) =>
            prev
              ? prev
              : `Solve the questions in this PDF (showing the first ${compressed.length} of ${pageCount} pages).`,
          );
        }
        return;
      }

      if (!file.type.startsWith("image/")) {
        alert("Please choose an image or PDF file.");
        return;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        alert("Image must be under 10 MB");
        return;
      }
      setFileBusy(true);
      const raw = await fileToDataUrl(file);
      const compressed = await compressImageDataUrl(raw);
      setPendingImage(compressed);
      setPendingExtraPages([]);
    } catch (err) {
      console.error("[Chat] File read failed:", err);
      alert("Sorry, I couldn't read that file. Try a clear photo instead.");
    } finally {
      setFileBusy(false);
    }
  }, []);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const prevMsgCountRef = useRef(0);
  // The reply whose second check has not come back yet. Its answer may change.
  const [checkingId, setCheckingId] = useState<string | null>(null);

  useEffect(() => {
    // Only auto-scroll when a new message is added or loading starts
    const added = messages.length > prevMsgCountRef.current;
    const last = messages[messages.length - 1];
    const el = scrollContainerRef.current;
    if (el && added && last?.role === "assistant") {
      // A reply is long now that the working is all on the page. Scrolling to the
      // bottom, as this used to, landed the pupil on the exam tip with the answer
      // and the offer to be taught out of sight above. Show where it starts, with
      // their own question just above it when that fits.
      requestAnimationFrame(() => {
        const bubbles = el.querySelectorAll<HTMLElement>("[data-message]");
        const reply = bubbles[bubbles.length - 1];
        const asked = bubbles[bubbles.length - 2];
        if (!reply) return;
        const top = el.getBoundingClientRect().top;
        const from = asked && asked.offsetHeight < el.clientHeight * 0.3 ? asked : reply;
        el.scrollTop += from.getBoundingClientRect().top - top - 12;
      });
    } else if (el && (added || (loading && last?.role === "user"))) {
      requestAnimationFrame(() => {
        el.scrollTop = el.scrollHeight;
      });
    }
    prevMsgCountRef.current = messages.length;
  }, [messages, loading]);

  const clearPendingImage = useCallback(() => {
    setPendingImage(null);
    setPendingExtraPages([]);
  }, []);

  // ── Voice dictation (Web Speech API) ─────────────────────
  const speechBaseRef = useRef("");
  const { supported: micSupported, listening: micListening, start: startMic, stop: stopMic } =
    useSpeechRecognition({
      onResult: (transcript) => {
        const base = speechBaseRef.current;
        setInput(base ? `${base} ${transcript}` : transcript);
      },
    });
  const handleMicToggle = useCallback(() => {
    if (micListening) {
      stopMic();
    } else {
      speechBaseRef.current = input.trim();
      startMic();
    }
  }, [micListening, startMic, stopMic, input]);

  const sendMessage = async (text?: string, opts?: { fullWorking?: boolean }) => {
    // "Show me the full working" after a hint: the same question, solved, whatever
    // the mode switch says.
    const asHint = hintMode && !opts?.fullWorking;
    // In LaTeX mode, wrap the student's typed expression in $...$ so the whole
    // pipeline treats it as maths. Suggestion chips (which pass `text`) are
    // sent verbatim.
    const content =
      text ?? (latexMode ? wrapLatexForSend(input) : input.trim());
    if (!content && !pendingImage) return;
    if (loading) return;

    // ── Auth / usage gating ──────────────────────────────
    if (!user) {
      // Anonymous user: allow 1 prompt, then require sign-up
      const anonCount = getAnonPromptCount();
      if (anonCount >= 1) {
        setPendingSendText(content);
        setShowAuthModal(true);
        return;
      }
    } else if ((promptsLimit ?? fairUseCap) !== null && promptsUsed >= (promptsLimit ?? fairUseCap ?? Infinity)) {
      // Today's questions on this plan are used up (or Unlimited's fair-use cap).
      setShowPaywall(true);
      return;
    }

    const imageUrl = pendingImage || undefined;
    // Teach-me-a-topic mode: the input is a topic, not a question.
    const isLesson = teachMode && !imageUrl && !!content;
    const allImages = pendingImage ? [pendingImage, ...pendingExtraPages] : [];
    const imageUrls = allImages.length > 1 ? allImages : undefined;

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: isLesson
        ? `Teach me: ${content}`
        : content || (imageUrl ? "Solve this question from the photo" : ""),
      imageUrl,
      imageUrls,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setPendingImage(null);
    setPendingExtraPages([]);
    setLoading(true);

    try {
      const history = historyForRequest([...messages, userMsg]);

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: history,
          level,
          examBoard,
          tier: level === "GCSE" ? (localStorage.getItem("mathrix_gcse_tier") || "higher") : undefined,
          subject: selectedSubject,
          hintMode: isLesson ? false : asHint,
          lessonMode: isLesson,
          topic: isLesson ? content : undefined,
        }),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        console.error(`[Chat] HTTP ${res.status}:`, errText);
        throw new Error(res.status === 413 ? "Image is too large. Please use a smaller photo." : `Request failed (${res.status})`);
      }
      if (!res.body) throw new Error("No response body");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let msgId: string | null = null;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        // Parse SSE events from buffer
        const parts = buffer.split("\n\n");
        buffer = parts.pop() || "";

        for (const part of parts) {
          let eventName = "message";
          let eventData = "";
          for (const line of part.split("\n")) {
            if (line.startsWith("event: ")) eventName = line.slice(7);
            else if (line.startsWith("data: ")) eventData = line.slice(6);
          }
          if (!eventData) continue;

          const parsed = JSON.parse(eventData);

          if (eventName === "error") {
            if (parsed.error === "limit_reached") {
              // The server counts; trust it over what this page thought.
              if (typeof parsed.limit === "number") {
                if (parsed.plan === "unlimited") setFairUseCap(parsed.limit);
                else setPromptsLimit(parsed.limit);
                setPromptsUsed(parsed.limit);
              }
              setShowPaywall(true);
              setMessages((prev) => prev.filter((m) => m.id !== userMsg.id));
              return;
            }
            if (parsed.error === "auth_required") {
              setShowAuthModal(true);
              setMessages((prev) => prev.filter((m) => m.id !== userMsg.id));
              return;
            }
            // An anonymous visitor out of free questions. Offer the free
            // account, not the paywall — signing in is the cheaper next step for
            // them and the better conversion for us.
            if (parsed.error === "anon_limit_reached") {
              setShowAuthModal(true);
              setMessages((prev) => prev.filter((m) => m.id !== userMsg.id));
              return;
            }
            throw new Error(parsed.error || "Request failed");
          }

          if (eventName === "solver_done") {
            // Track usage
            if (!user) {
              incrementAnonPromptCount();
            } else {
              setPromptsUsed((prev) => prev + 1);
            }

            // Track skill attempt
            if (parsed.whiteboard?.topic) {
              recordSkillAttempt(parsed.whiteboard.topic as string);
            }

            msgId = crypto.randomUUID();
            const replyId = msgId;
            const replyKind: AnswerKind =
              parsed.kind === "followup" || parsed.kind === "hint"
                ? parsed.kind
                : isLesson
                  ? "lesson"
                  : asHint
                    ? "hint"
                    : "solve";
            setCheckingId(replyId);

            if (parsed.whiteboard) {
              writeOut.current.add(msgId);
              setWhiteboardResponses((prev) => {
                const next = new Map(prev);
                next.set(msgId!, parsed.whiteboard as WhiteboardResponse);
                return next;
              });
            }

            setMessages((prev) => [
              ...prev,
              {
                id: msgId!,
                role: "assistant",
                content: JSON.stringify(parsed.response),
                parsed: parsed.response as TutorResponse,
                kind: replyKind,
                timestamp: new Date(),
              },
            ]);
          }

          if (eventName === "verification_done" && msgId) {
            setCheckingId(null);
            // Update whiteboard with verified/corrected data
            if (parsed.whiteboard) {
              setWhiteboardResponses((prev) => {
                const next = new Map(prev);
                next.set(msgId!, parsed.whiteboard as WhiteboardResponse);
                return next;
              });
            }
          }
        }
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : "Something went wrong";
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: "",
          parsed: {
            type: "explanation",
            intro: failureMessage(errorMsg),
            steps: [],
            conclusion: "",
          },
          timestamp: new Date(),
        },
      ]);
    } finally {
      setLoading(false);
      setCheckingId(null);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  };

  const handleSignOut = async () => {
    // Only this browser. The library's default signs the account out on every
    // device at once, which is why people found themselves signed out at
    // random: signing out on a phone ended the session on their laptop too.
    await supabase.auth.signOut({ scope: "local" });
    setUser(null);
    setSubscriptionStatus("free");
    setPromptsUsed(0);
    setPromptsLimit(PLANS.free.dailyPrompts);
    setFairUseCap(null);
    setMessages([]);
  };

  const handleManageSubscription = async () => {
    try {
      const res = await fetch("/api/stripe/portal", { method: "POST" });
      const data = await res.json();
      if (data.url) window.location.href = data.url;
    } catch { /* ignore */ }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-white relative">
      {/* ── Intro overlay ─────────────────────────────────── */}
      <AnimatePresence>
        {showIntro && <IntroOverlay onDone={() => { localStorage.setItem("mathrix_intro_seen", "1"); setShowIntro(false); }} />}
      </AnimatePresence>

      {/* ── Auth Modal ────────────────────────────────────── */}
      <AnimatePresence>
        {showAuthModal && (
          <AuthModal
            // From the header, a school's teachers and pupils go on to their pages; signing in to send a question stays here.
            route={!pendingSendText}
            initialTab={pendingSendText ? "signup" : "signin"}
            onClose={() => { setShowAuthModal(false); setPendingSendText(undefined); }}
            onAuthenticated={() => {
              setShowAuthModal(false);
              fetchUsage();
              // Re-attempt the blocked send after auth
              if (pendingSendText) {
                const t = pendingSendText;
                setPendingSendText(undefined);
                setTimeout(() => sendMessage(t), 300);
              }
            }}
          />
        )}
      </AnimatePresence>

      {/* ── Paywall Modal ──────────────────────────────────── */}
      <AnimatePresence>
        {showPaywall && (
          <PaywallModal onClose={() => setShowPaywall(false)} currentPlan={plan.id} onSwitched={onPlanSwitched} />
        )}
      </AnimatePresence>

      {/* ── Activating Pro overlay ──────────────────────────── */}
      <AnimatePresence>
        {activatingPro && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm"
          >
            <div className="bg-white rounded-2xl p-8 flex flex-col items-center gap-4 shadow-xl">
              <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
              <p className="text-gray-800 font-semibold text-lg">Activating your plan...</p>
              <p className="text-gray-500 text-sm">This may take a few seconds</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Pricing Modal ──────────────────────────────────── */}
      <AnimatePresence>
        {showPricing && (
          <PricingModal
            onClose={() => setShowPricing(false)}
            onUpgrade={() => { setShowPricing(false); setShowAuthModal(true); }}
            onSwitched={onPlanSwitched}
            isLoggedIn={!!user}
            currentPlan={plan.id}
          />
        )}
      </AnimatePresence>

      {/* ── Top bar ───────────────────────────────────────── */}
      <header className="relative flex items-center justify-between gap-2 px-3 sm:px-6 py-2.5 sm:py-3 flex-shrink-0 z-20 border-b border-gray-100 bg-white/80 backdrop-blur-md">
        {/* Logo */}
        <div className="flex items-center flex-shrink-0 min-w-0 gap-2">
          {fromPractice && (
            <Link
              href="/subjects"
              className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 font-medium transition-colors"
            >
              <ArrowLeft size={14} /> <span className="hidden sm:inline">Back to Practice</span>
            </Link>
          )}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="Mathrix" className="w-auto h-6 sm:h-9 xl:h-8 2xl:h-9" />
        </div>
        <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
          {messages.length > 0 && (
            <button
              onClick={() => setMessages([])}
              className="hidden sm:flex items-center gap-1.5 text-xs text-gray-400 hover:text-gray-600 transition-colors"
              title="New chat"
              aria-label="New chat"
            >
              <RotateCcw size={13} /> <span className="hidden lg:inline">New chat</span>
            </button>
          )}
          {/* Every destination is a button on the row below the bar (from
              md up); on a phone the menu button lists them all. */}
          <Link
            href="/portal"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 transition-colors"
          >
            <GraduationCap size={15} /> Tutor Portal
          </Link>

          <span className="hidden sm:block h-5 w-px bg-gray-200 mx-1" aria-hidden />

          <button
            onClick={() => setShowPricing(true)}
            className="hidden sm:inline-flex px-3 py-1.5 rounded-lg border border-gray-300 text-sm font-semibold text-gray-700 hover:text-gray-900 hover:border-gray-400 hover:bg-gray-50 transition-colors"
          >
            Pricing
          </button>
          <TierSelector
            value={level}
            onChange={(t) => {
              setLevel(t);
              localStorage.setItem("mathrix_tier", t);
            }}
          />
          <button
            type="button"
            onClick={() => setShowMobileMenu((open) => !open)}
            className="md:hidden grid place-items-center w-9 h-9 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
            aria-label={showMobileMenu ? "Close menu" : "Open menu"}
            aria-expanded={showMobileMenu}
          >
            {showMobileMenu ? <X size={20} /> : <Menu size={20} />}
          </button>
          {user ? (
            <div className="flex items-center gap-1 sm:gap-2">
              <NotificationBell />
              {plan.id !== "free" && (
                <span title={schoolName ? `Through ${schoolName}` : undefined} className="hidden lg:inline text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">{plan.name}</span>
              )}
              {plan.id !== "free" && !schoolName && (
                <button
                  onClick={handleManageSubscription}
                  className="hidden sm:grid w-8 h-8 rounded-full place-items-center text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
                  title="Manage subscription"
                >
                  <CreditCard size={16} />
                </button>
              )}
              <button
                onClick={handleSignOut}
                className="hidden sm:grid w-8 h-8 rounded-full place-items-center text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
                title="Sign out"
              >
                <LogOut size={16} />
              </button>
              <Link
                href="/account"
                className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                title="Account"
              >
                {(user.user_metadata?.full_name?.[0] || user.email?.[0] || "U").toUpperCase()}
              </Link>
            </div>
          ) : (
            <button
              onClick={() => setShowAuthModal(true)}
              className="text-xs sm:text-sm font-medium px-3 sm:px-4 py-1.5 rounded-full text-white transition-colors flex-shrink-0 whitespace-nowrap"
              style={{ background: "#2563eb" }}
            >
              Sign in
            </button>
          )}
        </div>

        <AnimatePresence>
          {showMobileMenu && (
            <>
              <button
                type="button"
                className="md:hidden fixed inset-0 top-14 bg-black/20 z-10"
                aria-label="Close menu"
                onClick={() => setShowMobileMenu(false)}
              />
              <motion.nav
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.15 }}
                className="md:hidden absolute left-0 right-0 top-full border-b border-gray-200 bg-white shadow-lg z-20 px-4 py-3"
              >
                <div className="flex flex-col gap-1">
                  {messages.length > 0 && (
                    <button
                      onClick={() => {
                        setMessages([]);
                        setShowMobileMenu(false);
                      }}
                      className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                      <RotateCcw size={16} /> New chat
                    </button>
                  )}
                  {user && <Link href="/homework" onClick={() => setShowMobileMenu(false)} className="px-3 py-2.5 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">My homework</Link>}
                  {user && <Link href="/plan" onClick={() => setShowMobileMenu(false)} className="px-3 py-2.5 rounded-lg text-sm font-semibold text-indigo-700 hover:bg-indigo-50">Today&apos;s plan</Link>}
                  <Link href="/subjects" onClick={() => setShowMobileMenu(false)} className="px-3 py-2.5 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">Practice</Link>
                  <Link href="/progress" onClick={() => setShowMobileMenu(false)} className="px-3 py-2.5 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">Progress</Link>
                  <Link href="/revision" onClick={() => setShowMobileMenu(false)} className="px-3 py-2.5 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">Revision</Link>
                  <Link href="/syllabus" onClick={() => setShowMobileMenu(false)} className="px-3 py-2.5 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">Syllabus</Link>
                  <Link href="/topics" onClick={() => setShowMobileMenu(false)} className="px-3 py-2.5 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">Topic Tests</Link>
                  <Link href="/grades" onClick={() => setShowMobileMenu(false)} className="px-3 py-2.5 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">Topics by grade</Link>
                  <Link href="/exam-papers" onClick={() => setShowMobileMenu(false)} className="px-3 py-2.5 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">Past Papers</Link>
                  <Link href="/a-level" onClick={() => setShowMobileMenu(false)} className="px-3 py-2.5 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">A-Level</Link>
                  <div className="my-1 h-px bg-gray-100" />
                  <Link href="/school" onClick={() => setShowMobileMenu(false)} className="px-3 py-2.5 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">School</Link>
                  <AdminLink onClick={() => setShowMobileMenu(false)} className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg text-sm font-semibold text-indigo-700 hover:bg-indigo-50" />
                  <Link href="/live" onClick={() => setShowMobileMenu(false)} className="px-3 py-2.5 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50">Live lessons</Link>
                  <Link href="/portal" onClick={() => setShowMobileMenu(false)} className="px-3 py-2.5 rounded-lg text-sm font-medium text-indigo-700 hover:bg-indigo-50">Tutor Portal</Link>
                  <button
                    onClick={() => {
                      setShowPricing(true);
                      setShowMobileMenu(false);
                    }}
                    className="text-left px-3 py-2.5 rounded-lg border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                  >
                    Pricing
                  </button>
                  {user && plan.id !== "free" && !schoolName && (
                    <button
                      onClick={() => {
                        handleManageSubscription();
                        setShowMobileMenu(false);
                      }}
                      className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                      <CreditCard size={16} /> Manage subscription
                    </button>
                  )}
                  {user && (
                    <button
                      onClick={() => {
                        handleSignOut();
                        setShowMobileMenu(false);
                      }}
                      className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                      <LogOut size={16} /> Sign out
                    </button>
                  )}
                </div>
              </motion.nav>
            </>
          )}
        </AnimatePresence>
      </header>

      {/* ── Every destination, each a button, from tablet width up ─────────
          Nothing is folded away: the row wraps if a screen is too narrow
          for it. On a phone it is not shown; the menu button lists them all. */}
      <nav
        aria-label="Main"
        className="hidden md:flex flex-wrap items-center justify-center gap-1.5 px-6 py-2 flex-shrink-0 z-10 border-b border-gray-100 bg-white/80 backdrop-blur-md"
      >
        {user && <Link href="/plan" className={NAV_BUTTON_ADMIN}>Today&apos;s plan</Link>}
        {user && <Link href="/homework" className={NAV_BUTTON}>Homework</Link>}
        <Link href="/subjects" className={NAV_BUTTON}>Practice</Link>
        <Link href="/progress" className={NAV_BUTTON}>Progress</Link>
        <Link href="/revision" className={NAV_BUTTON}>Revision</Link>
        <Link href="/syllabus" className={NAV_BUTTON}>Syllabus</Link>
        <Link href="/topics" className={NAV_BUTTON}>Topic Tests</Link>
        <Link href="/grades" className={NAV_BUTTON}>Topics by grade</Link>
        <Link href="/exam-papers" className={NAV_BUTTON}>Past Papers</Link>
        <Link href="/a-level" className={NAV_BUTTON}>A-Level</Link>
        <span className="mx-1 h-5 w-px bg-gray-200" aria-hidden />
        <Link href="/school" className={NAV_BUTTON}>School</Link>
        <AdminLink className={NAV_BUTTON_ADMIN} />
        <Link href="/live" className={NAV_BUTTON_LIVE}>
          <span className="w-1.5 h-1.5 rounded-full bg-red-500" aria-hidden />
          Live
        </Link>
      </nav>

      {/* ── Hero / Chat area ──────────────────────────────── */}
      {isHero ? (
        <HeroLanding
          input={input}
          setInput={setInput}
          loading={loading}
          pendingImage={pendingImage}
          setPendingImage={setPendingImage}
          pendingExtraCount={pendingExtraPages.length}
          clearPendingImage={clearPendingImage}
          fileInputRef={fileInputRef}
          cameraInputRef={cameraInputRef}
          inputRef={inputRef}
          handleImageSelect={handleImageSelect}
          handleKeyDown={handleKeyDown}
          sendMessage={sendMessage}
          hintMode={hintMode}
          setHintMode={setHintMode}
          teachMode={teachMode}
          setTeachMode={setTeachMode}
          latexMode={latexMode}
          setLatexMode={setLatexMode}
          fileBusy={fileBusy}
          micSupported={micSupported}
          micListening={micListening}
          onMicToggle={handleMicToggle}
          onShowSkillMap={() => setShowSkillMap(true)}
          showGradeTest={level === "GCSE"}
        />
      ) : (
        <>
          {/* Messages */}
          {/* "relative" matters. KaTeX hides a copy of each formula for screen
              readers with position: absolute. With nothing positioned between
              them and the page frame, those copies were laid out against the
              frame itself, far below its bottom edge, so the frame could scroll
              although it is meant to be fixed: the header slid off the top and a
              blank band opened under the question box. */}
          <div ref={scrollContainerRef} className="relative flex-1 overflow-y-auto px-4 py-6">
            {/* One column, the width of the question box below. On a wide screen the
                question sat at the far right, the answer at the far left and the
                box in the middle. */}
            <div className="mx-auto w-full max-w-4xl space-y-5">
            <AnimatePresence>
              {messages.map((msg, index) => {
                const wbr = whiteboardResponses.get(msg.id);
                // The question a hint answered, if it can be asked again as it
                // stands: typed, not a photo, which is not kept.
                const asked = messages[index - 1];
                const canAskAgain =
                  msg.kind === "hint" &&
                  asked?.role === "user" &&
                  !asked.imageUrl &&
                  !asked.imageUrls?.length &&
                  !!asked.content.trim();
                return (
                  <MessageBubble
                    key={msg.id}
                    message={msg}
                    whiteboardResponse={wbr}
                    write={writeOut.current.has(msg.id)}
                    kind={msg.kind}
                    checking={checkingId === msg.id}
                    onShowWorking={
                      canAskAgain && !loading
                        ? () => sendMessage(asked.content, { fullWorking: true })
                        : undefined
                    }
                    onWatchWhiteboard={
                      wbr
                        ? () => {
                            try {
                              if (typeof window !== "undefined" && window.speechSynthesis) {
                                // Prime/resume speech on user gesture to satisfy mobile autoplay policies
                                window.speechSynthesis.cancel();
                                const _u = new SpeechSynthesisUtterance("");
                                // speak then cancel to warm up voices
                                window.speechSynthesis.speak(_u);
                                window.speechSynthesis.cancel();
                              }
                            } catch {
                              /* ignore */
                            }
                            setWhiteboardData(wbr);
                          }
                        : undefined
                    }
                  />
                );
              })}
            </AnimatePresence>
            {/* Once the reply is on the page it says for itself that it is being
                checked; "working it out" under a finished answer was wrong. */}
            {loading && messages[messages.length - 1]?.role !== "assistant" && <TypingIndicator />}
            <div ref={bottomRef} />
            </div>
          </div>

          {/* Chat input bar */}
          <ChatInputBar
            input={input}
            setInput={setInput}
            loading={loading}
            pendingImage={pendingImage}
            setPendingImage={setPendingImage}
            pendingExtraCount={pendingExtraPages.length}
            clearPendingImage={clearPendingImage}
            fileInputRef={fileInputRef}
            cameraInputRef={cameraInputRef}
            inputRef={inputRef}
            handleImageSelect={handleImageSelect}
            handleKeyDown={handleKeyDown}
            sendMessage={sendMessage}
            hintMode={hintMode}
            setHintMode={setHintMode}
            teachMode={teachMode}
            setTeachMode={setTeachMode}
            latexMode={latexMode}
            setLatexMode={setLatexMode}
            fileBusy={fileBusy}
            micSupported={micSupported}
            micListening={micListening}
            onMicToggle={handleMicToggle}
          />
        </>
      )}

      {/* Hidden file input — photos and PDF question sheets */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,application/pdf"
        onChange={handleImageSelect}
        className="hidden"
      />

      {/* Hidden camera input — opens the rear camera directly on mobile */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleImageSelect}
        className="hidden"
      />

      {/* The pen that writes the answers out on their paper. It shows only while
          it is writing; the whiteboard lesson has its own. */}
      {!whiteboardData && <TeacherPointer x={0} y={0} visible={false} mode="write" writeOnly />}

      {/* ── Whiteboard overlay ─────────────────────────────── */}
      <AnimatePresence>
        {whiteboardData && (
          <WhiteboardTutor
            data={whiteboardData}
            onClose={() => setWhiteboardData(null)}
            onTryAnother={(topic) => {
              setWhiteboardData(null);
              window.dispatchEvent(new CustomEvent("mathrix:practice", { detail: { topic } }));
            }}
            onAskAbout={(step) => {
              setWhiteboardData(null);
              setInput(
                step
                  ? `I didn't understand the step "${step.replace(/\$/g, "")}". Can you explain it another way?`
                  : "I didn't understand part of that. Can you explain it another way?",
              );
              setTimeout(() => inputRef.current?.focus(), 50);
            }}
          />
        )}
      </AnimatePresence>

      {/* ── Skill map overlay ──────────────────────────────── */}
      <AnimatePresence>
        {showSkillMap && (
          <SkillMap
            onClose={() => setShowSkillMap(false)}
            onPractise={(topic) => {
              setShowSkillMap(false);
              setInput(`Give me a practice question on: ${topic}`);
              setTimeout(() => inputRef.current?.focus(), 50);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

/* ─────────────────────────────────────────────────────── */
/*  Hero Landing — matches mathrix.co.uk main page         */
/* ─────────────────────────────────────────────────────── */
interface InputProps {
  input: string;
  setInput: (v: string) => void;
  loading: boolean;
  pendingImage: string | null;
  setPendingImage: (v: string | null) => void;
  pendingExtraCount: number;
  clearPendingImage: () => void;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  cameraInputRef: React.RefObject<HTMLInputElement | null>;
  inputRef: React.RefObject<HTMLTextAreaElement | null>;
  handleImageSelect: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleKeyDown: (e: React.KeyboardEvent) => void;
  sendMessage: (text?: string) => void;
  hintMode: boolean;
  setHintMode: (v: boolean) => void;
  teachMode: boolean;
  setTeachMode: (v: boolean) => void;
  latexMode: boolean;
  setLatexMode: (v: boolean) => void;
  fileBusy: boolean;
  micSupported: boolean;
  micListening: boolean;
  onMicToggle: () => void;
  onShowSkillMap?: () => void;
  /** The grade test is for GCSE, so only shown when GCSE is chosen. */
  showGradeTest?: boolean;
}

/* Segmented mode toggle: Solve it · Hint · Teach me a topic */
function ModeToggle({
  hintMode,
  setHintMode,
  teachMode,
  setTeachMode,
}: {
  hintMode: boolean;
  setHintMode: (v: boolean) => void;
  teachMode: boolean;
  setTeachMode: (v: boolean) => void;
}) {
  const solveActive = !hintMode && !teachMode;
  return (
    <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-0.5 text-[11px]">
      <button
        onClick={() => { setHintMode(false); setTeachMode(false); }}
        className={`px-2.5 py-1 rounded-md font-semibold transition-all duration-150 ${solveActive ? "bg-white text-gray-800 shadow-sm" : "text-gray-600"}`}
      >
        Solve it
      </button>
      <button
        onClick={() => { setHintMode(true); setTeachMode(false); }}
        className={`px-2.5 py-1 rounded-md font-semibold transition-all duration-150 ${hintMode && !teachMode ? "bg-white text-amber-700 shadow-sm" : "text-gray-600"}`}
      >
        Hint only
      </button>
      <button
        onClick={() => { setTeachMode(true); setHintMode(false); }}
        className={`px-2.5 py-1 rounded-md font-semibold transition-all duration-150 ${teachMode ? "bg-white text-indigo-700 shadow-sm" : "text-gray-600"}`}
      >
        Teach me a topic
      </button>
    </div>
  );
}

function HeroLanding(props: InputProps) {
  const {
    input, setInput, loading, pendingImage, pendingExtraCount, clearPendingImage,
    fileInputRef, cameraInputRef, inputRef, handleKeyDown, sendMessage,
    hintMode, setHintMode, teachMode, setTeachMode, latexMode, setLatexMode, fileBusy,
    micSupported, micListening, onMicToggle, onShowSkillMap, showGradeTest,
  } = props;

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-3 sm:px-4 relative">
      {/* Subtle top gradient */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: "linear-gradient(180deg, #f3f4f6 0%, #ffffff 35%)",
        }}
      />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="flex flex-col items-center text-center z-10 w-full max-w-2xl"
      >
        {/* Heading */}
        {/* Logo in hero */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="Mathrix" className="w-auto h-8 sm:h-14 mb-5" />

        <h1 className="text-2xl sm:text-4xl md:text-5xl font-bold text-gray-900 mb-3 tracking-tight leading-tight">
          GCSE Maths. Step by step.
        </h1>
        <p className="text-gray-400 text-sm sm:text-base md:text-lg mb-8 sm:mb-10">
          Higher/Foundation Tier · Grades 1–9
        </p>

        {/* ── Input bar ──────────────────────────────────── */}
        {pendingImage && (
          <div className="mb-3 relative inline-block">
            <Image
              src={pendingImage}
              alt="Upload preview"
              width={160}
              height={80}
              unoptimized
              className="h-20 w-auto rounded-xl border border-gray-200 object-cover"
            />
            {pendingExtraCount > 0 && (
              <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded-md bg-black/60 text-white text-[10px] font-semibold">
                +{pendingExtraCount} {pendingExtraCount === 1 ? "page" : "pages"}
              </span>
            )}
            <button
              onClick={clearPendingImage}
              className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-500 flex items-center justify-center hover:bg-red-400 transition-colors"
            >
              <X size={10} className="text-white" />
            </button>
          </div>
        )}

        {latexMode && input.trim() && (
          <div className="mb-3 w-full flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/60 px-3 py-2 text-left">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-indigo-500 flex-shrink-0">
              LaTeX
            </span>
            <div className="text-gray-800 overflow-x-auto">
              <InlineMath text={wrapLatexForSend(input)} />
            </div>
          </div>
        )}

        <div
          className="w-full relative flex items-center rounded-full transition-all hero-input-bar"
          style={{
            background: "#ffffff",
            border: "1.5px solid #d1d5db",
          }}
        >
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={teachMode ? "Enter a topic to learn — e.g. Pythagoras' theorem" : latexMode ? "Type LaTeX, e.g. \\frac{1}{2} + x^2" : "Ask a GCSE maths question..."}
            rows={1}
            className="flex-1 bg-transparent text-gray-900 pl-4 sm:pl-5 pr-2 py-3 sm:py-4 text-sm sm:text-base resize-none focus:outline-none placeholder-gray-400"
            style={{ minHeight: 46, maxHeight: 120, fieldSizing: "content" } as React.CSSProperties}
          />
          <div className="flex items-center gap-1.5 mr-2">
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={loading || fileBusy}
              className="w-9 h-9 rounded-full flex items-center justify-center transition-all hover:bg-gray-100 active:scale-95 disabled:opacity-30"
              title="Upload a photo or PDF"
            >
              {fileBusy ? (
                <Loader2 size={16} className="animate-spin text-gray-400" />
              ) : (
                <ImagePlus size={16} className={pendingImage ? "text-blue-500" : "text-gray-400"} />
              )}
            </button>
            <button
              onClick={() => cameraInputRef.current?.click()}
              disabled={loading || fileBusy}
              className="w-9 h-9 rounded-full flex items-center justify-center transition-all hover:bg-gray-100 active:scale-95 disabled:opacity-30"
              title="Scan with camera"
            >
              <Camera size={16} className="text-gray-400" />
            </button>
            <button
              onClick={() => setLatexMode(!latexMode)}
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-all hover:bg-gray-100 active:scale-95 ${latexMode ? "bg-indigo-50" : ""}`}
              title="Type LaTeX"
            >
              <Sigma size={16} className={latexMode ? "text-indigo-500" : "text-gray-400"} />
            </button>
            {micSupported && (
              <button
                onClick={onMicToggle}
                disabled={loading}
                className={`w-9 h-9 rounded-full flex items-center justify-center transition-all hover:bg-gray-100 active:scale-95 disabled:opacity-30 ${micListening ? "bg-red-50" : ""}`}
                title={micListening ? "Stop dictation" : "Dictate your question"}
              >
                <Mic size={16} className={micListening ? "text-red-500 animate-pulse" : "text-gray-400"} />
              </button>
            )}
            <button
              onClick={() => sendMessage()}
              disabled={(!input.trim() && !pendingImage) || loading}
              aria-label="Send message"
              className="w-9 h-9 rounded-full flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed hover:scale-105 active:scale-95"
              style={{
                background: (input.trim() || pendingImage) ? "#22c55e" : "#d1d5db",
                boxShadow: (input.trim() || pendingImage)
                  ? "0 0 14px rgba(34,197,94,0.7), 0 0 28px rgba(34,197,94,0.4)"
                  : "none",
                transition: "background 0.3s ease, box-shadow 0.3s ease",
              }}
            >
              {loading ? (
                <Loader2 size={16} className="animate-spin text-white" />
              ) : (
                <ArrowUp size={16} className="text-white" strokeWidth={2.5} />
              )}
            </button>
          </div>
        </div>

        {/* Press Enter hint */}
        <p className="text-gray-400 text-sm mt-3">{teachMode ? "Press Enter to start the lesson" : "Press Enter to solve"}</p>

        {/* Bot helper text */}
        <p className="text-gray-500 text-sm mt-4">
          {teachMode
            ? "I'll teach the whole topic step by step — from the basics to worked examples."
            : "I'll solve it step by step and explain every mark."}
        </p>

        {/* Suggestion chip */}
        <motion.button
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.4 }}
          onClick={() => sendMessage(teachMode ? "Pythagoras' theorem" : "Solve x² − 5x − 6 = 0")}
          className="mt-5 group flex items-center gap-2 text-sm transition-all hover:scale-[1.02] active:scale-[0.98]"
        >
          <span className="text-gray-400">Try:</span>
          <span
            className="px-3.5 py-1.5 rounded-full flex items-center gap-1.5 transition-all"
            style={{
              background: "#ffffff",
              border: "1px solid #d1d5db",
              color: "#374151",
            }}
          >
            {teachMode ? "Teach me Pythagoras' theorem" : "Solve x² − 5x − 6 = 0"}
            <ArrowRight size={14} className="text-gray-400" />
          </span>
        </motion.button>

        {/* Mode toggle + My progress */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5, duration: 0.4 }}
          className="mt-4 flex items-center gap-3"
        >
          <ModeToggle
            hintMode={hintMode}
            setHintMode={setHintMode}
            teachMode={teachMode}
            setTeachMode={setTeachMode}
          />
          {onShowSkillMap && (
            <button
              onClick={onShowSkillMap}
              className="flex items-center gap-1.5 text-[11px] font-medium text-gray-500 hover:text-indigo-600 transition-colors"
            >
              <Sparkles size={12} />
              My progress
            </button>
          )}
        </motion.div>

        {showGradeTest && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6, duration: 0.4 }}
            className="mt-5"
          >
            <Link
              href="/grade-test"
              className="flex items-center gap-2 text-sm font-semibold px-4 py-2 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm transition-colors"
            >
              <Gauge size={15} />
              What grade am I? Take the 25-question test
              <ArrowRight size={14} />
            </Link>
          </motion.div>
        )}
      </motion.div>

      {/* Bottom section */}
      <div className="absolute bottom-4 sm:bottom-8 pb-[env(safe-area-inset-bottom)] flex flex-col items-center gap-3 sm:gap-4 px-4">
        <span className="text-[11px] font-medium text-gray-400">
          Mapped to GCSE Higher/Foundation Tier (Grades 1–9)
        </span>
        <button
          onClick={() => fileInputRef.current?.click()}
          className="flex items-center gap-2 text-sm px-4 py-1.5 rounded-full transition-colors"
          style={{
            border: "1px solid #22c55e",
            color: "#22c55e",
            background: "rgba(34, 197, 94, 0.05)",
          }}
        >
          <Camera size={14} />
          Upload a photo or PDF
        </button>

        {/* Legal + company links */}
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-gray-400">
          <Link href="/privacy" className="hover:text-gray-600 transition-colors">Privacy Policy</Link>
          <span className="text-gray-300">·</span>
          <Link href="/terms" className="hover:text-gray-600 transition-colors">Terms &amp; Conditions</Link>
          <span className="text-gray-300">·</span>
          <Link href="/contact" className="hover:text-gray-600 transition-colors">Contact</Link>
          <span className="text-gray-300">·</span>
          <span>{COMPANY.name} · Reg. {COMPANY.registrationNumber}</span>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────── */
/*  Chat Input Bar — shown below messages in chat mode     */
/* ─────────────────────────────────────────────────────── */
function ChatInputBar(props: InputProps) {
  const {
    input, setInput, loading, pendingImage, pendingExtraCount, clearPendingImage,
    fileInputRef, cameraInputRef, inputRef, handleKeyDown, sendMessage,
    hintMode, setHintMode, teachMode, setTeachMode, latexMode, setLatexMode, fileBusy,
    micSupported, micListening, onMicToggle,
  } = props;

  return (
    <div
      className="px-4 py-4 flex-shrink-0 border-t border-gray-100 bg-white"
    >
      {pendingImage && (
        <div className="max-w-4xl mx-auto mb-2">
          <div className="relative inline-block">
            <Image
              src={pendingImage}
              alt="Upload preview"
              width={160}
              height={80}
              unoptimized
              className="h-20 w-auto rounded-xl border border-gray-200 object-cover"
            />
            {pendingExtraCount > 0 && (
              <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded-md bg-black/60 text-white text-[10px] font-semibold">
                +{pendingExtraCount} {pendingExtraCount === 1 ? "page" : "pages"}
              </span>
            )}
            <button
              onClick={clearPendingImage}
              className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-500 flex items-center justify-center hover:bg-red-400 transition-colors"
            >
              <X size={10} className="text-white" />
            </button>
          </div>
        </div>
      )}

      {latexMode && input.trim() && (
        <div className="max-w-4xl mx-auto mb-2 flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/60 px-3 py-2">
          <span className="text-[10px] font-semibold uppercase tracking-wide text-indigo-500 flex-shrink-0">
            LaTeX
          </span>
          <div className="text-gray-800 overflow-x-auto">
            <InlineMath text={wrapLatexForSend(input)} />
          </div>
        </div>
      )}

      <div className="max-w-4xl mx-auto">
        <div
          className="relative flex items-end rounded-2xl transition-all"
          style={{
            background: "#ffffff",
            border: "1px solid #e5e7eb",
            boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
          }}
        >
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={loading || fileBusy}
            className="flex-shrink-0 mb-2 ml-2 w-9 h-9 rounded-xl flex items-center justify-center transition-all hover:bg-gray-100 active:scale-95 disabled:opacity-30"
            title="Upload a photo or PDF"
          >
            {fileBusy ? (
              <Loader2 size={16} className="animate-spin text-gray-400" />
            ) : (
              <ImagePlus size={16} className={pendingImage ? "text-emerald-500" : "text-gray-400"} />
            )}
          </button>
          <button
            onClick={() => cameraInputRef.current?.click()}
            disabled={loading || fileBusy}
            className="flex-shrink-0 mb-2 w-9 h-9 rounded-xl flex items-center justify-center transition-all hover:bg-gray-100 active:scale-95 disabled:opacity-30"
            title="Scan with camera"
          >
            <Camera size={16} className="text-gray-400" />
          </button>
          <button
            onClick={() => setLatexMode(!latexMode)}
            className={`flex-shrink-0 mb-2 w-9 h-9 rounded-xl flex items-center justify-center transition-all hover:bg-gray-100 active:scale-95 ${latexMode ? "bg-indigo-50" : ""}`}
            title="Type LaTeX"
          >
            <Sigma size={16} className={latexMode ? "text-indigo-500" : "text-gray-400"} />
          </button>
          {micSupported && (
            <button
              onClick={onMicToggle}
              disabled={loading}
              className={`flex-shrink-0 mb-2 w-9 h-9 rounded-xl flex items-center justify-center transition-all hover:bg-gray-100 active:scale-95 disabled:opacity-30 ${micListening ? "bg-red-50" : ""}`}
              title={micListening ? "Stop dictation" : "Dictate your question"}
            >
              <Mic size={16} className={micListening ? "text-red-500 animate-pulse" : "text-gray-400"} />
            </button>
          )}

          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={teachMode ? "Enter a topic to learn — e.g. Fractions" : latexMode ? "Type LaTeX, e.g. \\frac{1}{2} + x^2" : "Ask a question"}
            rows={1}
            className="flex-1 bg-transparent text-gray-900 px-2 py-3.5 text-base resize-none focus:outline-none placeholder-gray-400"
            style={{ minHeight: 54, maxHeight: 180, fieldSizing: "content" } as React.CSSProperties}
          />

          <button
            onClick={() => sendMessage()}
            disabled={(!input.trim() && !pendingImage) || loading}
            aria-label="Send message"
            className="flex-shrink-0 mb-2 mr-2 w-9 h-9 rounded-xl flex items-center justify-center transition-all disabled:opacity-20 disabled:cursor-not-allowed hover:scale-105 active:scale-95"
            style={{
              background: (input.trim() || pendingImage) ? "#22c55e" : "#10b981",
              boxShadow: (input.trim() || pendingImage)
                ? "0 0 14px rgba(34,197,94,0.7), 0 0 28px rgba(34,197,94,0.4)"
                : "0 2px 8px rgba(16,185,129,0.3)",
              transition: "background 0.3s ease, box-shadow 0.3s ease",
            }}
          >
            {loading ? (
              <Loader2 size={16} className="animate-spin text-white" />
            ) : (
              <ArrowUp size={16} className="text-white" strokeWidth={2.5} />
            )}
          </button>
        </div>
      </div>
      <div className="flex items-center justify-center gap-3 mt-2">
        <ModeToggle
          hintMode={hintMode}
          setHintMode={setHintMode}
          teachMode={teachMode}
          setTeachMode={setTeachMode}
        />
        <span className="hidden sm:inline text-[11px] text-gray-400">Enter to send · 📷 photo/PDF · ∑ LaTeX</span>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────── */
/*  Message bubble                                         */
/* ─────────────────────────────────────────────────────── */
function MessageBubble({
  message,
  whiteboardResponse,
  kind = "solve",
  checking = false,
  onWatchWhiteboard,
  onShowWorking,
  write = false,
}: {
  message: ChatMessage;
  whiteboardResponse?: WhiteboardResponse;
  /** What the pupil asked for: a solution, a hint, a lesson or a follow-up. */
  kind?: AnswerKind;
  /** The answer's second check has not come back yet. */
  checking?: boolean;
  onWatchWhiteboard?: () => void;
  /** After a hint: ask the same question again for the full solution. */
  onShowWorking?: () => void;
  /** A new answer: written out on the paper with the pen, not shown already written. */
  write?: boolean;
}) {
  if (message.role === "user") {
    return (
      <motion.div
        data-message="user"
        initial={{ opacity: 0, x: 20, y: 6 }}
        animate={{ opacity: 1, x: 0, y: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 24 }}
        className="flex justify-end items-end gap-2.5"
      >
        <div
          className="text-white text-base px-5 py-3.5 rounded-2xl rounded-br-md max-w-[78%] leading-relaxed"
          style={{
            background: "linear-gradient(135deg, #059669, #10b981)",
            boxShadow: "0 2px 12px rgba(5,150,105,0.2)",
          }}
        >
          {(message.imageUrls && message.imageUrls.length > 1
            ? message.imageUrls
            : message.imageUrl
              ? [message.imageUrl]
              : []
          ).map((src, i) => (
            <Image
              key={i}
              src={src}
              alt={`Uploaded question${message.imageUrls && message.imageUrls.length > 1 ? ` page ${i + 1}` : ""}`}
              width={768}
              height={384}
              unoptimized
              className="rounded-xl mb-2.5 max-h-48 object-contain w-full"
              style={{ border: "1px solid rgba(255,255,255,0.2)" }}
            />
          ))}
          {message.content}
        </div>
        <div
          className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center"
          style={{ background: "linear-gradient(135deg, #059669, #10b981)" }}
        >
          <User size={14} className="text-white" />
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      data-message="assistant"
      initial={{ opacity: 0, x: -20, y: 6 }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 24 }}
      className="flex items-start gap-3"
    >
      <div
        className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center mt-0.5"
        style={{
          background: "linear-gradient(135deg, #059669, #10b981)",
          boxShadow: "0 2px 8px rgba(16,185,129,0.2)",
        }}
      >
        <Sparkles size={14} className="text-white" />
      </div>

      <div className="w-full min-w-0">
        {/* Who is talking. The offer below asks the pupil to watch him teach. */}
        <p className="mb-1.5 mt-1.5 text-xs font-semibold text-gray-500">{TEACHER_NAME}</p>
        <div
          className={`rounded-2xl rounded-tl-md ${whiteboardResponse ? "px-0 py-0" : "px-4 py-4"}`}
          style={
            whiteboardResponse
              ? {}
              : {
                  background: "#f9fafb",
                  border: "1px solid #e5e7eb",
                }
          }
        >
          {whiteboardResponse ? (
            // The offer to be taught is drawn by the renderer, straight under the
            // answer. It leaves it out for a lesson that failed to generate: there
            // is nothing to watch, and the offer reads as though there were.
            <WhiteboardRenderer
              data={whiteboardResponse}
              kind={kind}
              answerFirst
              checking={checking}
              onWatch={onWatchWhiteboard}
              onShowWorking={onShowWorking}
              persist
              paper
              write={write}
            />
          ) : message.parsed ? (
            <>
              <EquationChain data={message.parsed} />
              {onWatchWhiteboard && (
                <div className="mt-4">
                  <TeachCard compact onWatch={onWatchWhiteboard} title={answerView(kind).watchTitle} />
                </div>
              )}
            </>
          ) : (
            <p className="text-gray-700 text-base leading-relaxed"><InlineMath text={message.content} /></p>
          )}
        </div>
      </div>
    </motion.div>
  );
}

/* ─────────────────────────────────────────────────────── */
/*  Typing indicator                                       */
/* ─────────────────────────────────────────────────────── */
function TypingIndicator() {
  // A reply takes a while. Say so once the wait has become noticeable, so it
  // does not look stuck.
  const [waiting, setWaiting] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setWaiting(true), 6000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 24 }}
      className="flex items-start gap-3"
    >
      <div
        className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center"
        style={{
          background: "linear-gradient(135deg, #059669, #10b981)",
          boxShadow: "0 2px 8px rgba(16,185,129,0.2)",
        }}
      >
        <Sparkles size={14} className="text-white" />
      </div>
      <div
        className="rounded-2xl rounded-tl-md px-5 py-4"
        style={{
          background: "#f9fafb",
          border: "1px solid #e5e7eb",
        }}
      >
        <div className="flex items-center gap-2.5">
          <div className="flex gap-1.5">
            {[0, 1, 2].map((i) => (
              <motion.div
                key={i}
                className="w-2 h-2 rounded-full bg-emerald-500"
                animate={{ y: [0, -6, 0], opacity: [0.3, 1, 0.3] }}
                transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.15 }}
              />
            ))}
          </div>
          <span className="text-sm text-gray-500">{TEACHER_NAME} is working it out…</span>
        </div>
        {waiting && (
          <p className="mt-2 text-xs text-gray-400">
            This usually takes about 20 seconds.
          </p>
        )}
      </div>
    </motion.div>
  );
}
