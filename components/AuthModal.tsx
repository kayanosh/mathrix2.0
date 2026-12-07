"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { X, Mail, Lock, User, Loader2, ArrowLeft, School, Backpack } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { placeAfterSignIn, type SignInAs } from "@/lib/after-sign-in";

type Tab = "signin" | "signup" | "forgot";

interface AuthModalProps {
  onClose: () => void;
  onAuthenticated: () => void;
  /** Which tab it opens on. Sign-up unless told. */
  initialTab?: Exclude<Tab, "forgot">;
  /**
   * Who is signing in, when the page already knows (an invitation, the school
   * sign-up page). Left out, the box first asks: a school, or a student.
   */
  who?: SignInAs;
  /**
   * Send the person on after signing in: a school's teachers and pupils to its
   * KS2 or GCSE pages, "school" accounts in no school to /school. A student
   * in no school stays where they are.
   */
  route?: boolean;
}

const input =
  "w-full pl-10 pr-4 py-2.5 rounded-lg border border-gray-200 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all";

export default function AuthModal({ onClose, onAuthenticated, initialTab = "signup", who, route = false }: AuthModalProps) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [as, setAs] = useState<SignInAs | null>(who ?? null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [resetSent, setResetSent] = useState(false);

  const supabase = createClient();

  /** Signed in: go to the right pages, or let the page that opened the box carry on. */
  async function finish() {
    if (route) {
      const place = await placeAfterSignIn(as);
      if (place && place !== window.location.pathname) {
        window.location.href = place;
        return;
      }
    }
    onAuthenticated();
  }

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (tab === "signup") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName },
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });
        if (signUpError) throw signUpError;

        // If Supabase requires email confirmation, session will be null
        if (!data.session) {
          // Auto sign-in immediately (works when email confirmation is disabled)
          const { error: signInError } = await supabase.auth.signInWithPassword({
            email,
            password,
          });
          if (signInError) {
            // Email confirmation is likely required
            setError("Check your email to confirm your account, then sign in.");
            setTab("signin");
            setLoading(false);
            return;
          }
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (signInError) throw signInError;
      }
      await finish();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const res = await fetch("/api/auth/forgot", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    }).catch(() => null);
    const body = res ? await res.json().catch(() => ({})) : {};
    setLoading(false);
    if (!res?.ok) return setError(body.error || "Could not send the email. Try again.");
    setResetSent(true);
  };

  const handleGoogleAuth = async () => {
    setError("");
    const here = window.location.pathname;
    // Google sends the person back through /auth/callback; /auth/continue then routes them.
    const next = route ? `/auth/continue?as=${as ?? "student"}&back=${encodeURIComponent(here)}` : here;
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });
    if (oauthError) {
      setError(oauthError.message);
    }
  };

  // A school's staff do not make accounts here: the school signs up on its
  // own page, and teachers come in through their invitation.
  const schoolSignUp = !who && as === "school" && tab === "signup";
  const title = !as
    ? "Who's signing in?"
    : tab === "forgot"
      ? "Reset your password"
      : tab === "signup"
        ? as === "school"
          ? "New to Mathrix?"
          : "Create your free account"
        : "Welcome back";

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
          className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 pt-6 pb-2">
            <h2 className="text-xl font-bold text-gray-900">{title}</h2>
            <button
              onClick={onClose}
              aria-label="Close"
              className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
            >
              <X size={18} />
            </button>
          </div>

          <div className="px-6 pb-6">
            {!as ? (
              /* Step 1: a school, or a student */
              <div className="mt-3 grid gap-3">
                <button
                  type="button"
                  onClick={() => setAs("school")}
                  className="flex items-center gap-4 rounded-xl border-2 border-gray-200 p-4 text-left transition-colors hover:border-indigo-400 hover:bg-indigo-50/50"
                >
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-indigo-100 text-indigo-700">
                    <School size={22} />
                  </span>
                  <span>
                    <span className="block font-bold text-gray-900">School</span>
                    <span className="block text-sm text-gray-500">Teachers and school staff</span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setAs("student")}
                  className="flex items-center gap-4 rounded-xl border-2 border-gray-200 p-4 text-left transition-colors hover:border-indigo-400 hover:bg-indigo-50/50"
                >
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700">
                    <Backpack size={22} />
                  </span>
                  <span>
                    <span className="block font-bold text-gray-900">Student</span>
                    <span className="block text-sm text-gray-500">Pupils, and anyone learning on their own</span>
                  </span>
                </button>
              </div>
            ) : tab === "forgot" ? (
              /* Forgot password */
              <div className="mt-3">
                {resetSent ? (
                  <p className="rounded-lg bg-emerald-50 px-3 py-3 text-sm text-emerald-800">
                    If <b>{email}</b> has a Mathrix account, an email with a link to choose a new password is on its way. The link works for one
                    hour. Check your spam folder if it does not arrive.
                  </p>
                ) : (
                  <form onSubmit={handleForgot} className="space-y-3">
                    <p className="text-sm text-gray-600">Type the email you sign in with, and we will email you a link to choose a new password.</p>
                    <div className="relative">
                      <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input type="email" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} required className={input} />
                    </div>
                    {error && <p className="text-red-500 text-xs px-1">{error}</p>}
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-2.5 rounded-lg text-sm font-semibold text-white transition-all hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2"
                      style={{ background: "#2563eb" }}
                    >
                      {loading && <Loader2 size={16} className="animate-spin" />}
                      Email me a reset link
                    </button>
                  </form>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setTab("signin");
                    setError("");
                    setResetSent(false);
                  }}
                  className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-800"
                >
                  <ArrowLeft size={14} /> Back to sign in
                </button>
              </div>
            ) : (
              <>
                {!who && (
                  <p className="mt-1 text-sm text-gray-500">
                    {as === "school" ? "Signing in for a school." : "Signing in as a student."}{" "}
                    <button
                      type="button"
                      onClick={() => {
                        setAs(null);
                        setError("");
                      }}
                      className="font-medium text-indigo-600 hover:text-indigo-800"
                    >
                      Change
                    </button>
                  </p>
                )}

                {/* Tab toggle */}
                <div className="flex gap-1 bg-gray-100 rounded-lg p-1 mt-3 mb-5">
                  {(["signin", "signup"] as Tab[]).map((t) => (
                    <button
                      key={t}
                      onClick={() => {
                        setTab(t);
                        setError("");
                      }}
                      className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${
                        tab === t ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
                      }`}
                    >
                      {t === "signup" ? "Sign up" : "Sign in"}
                    </button>
                  ))}
                </div>

                {schoolSignUp ? (
                  <div className="space-y-3 text-sm text-gray-600">
                    <p>
                      <b className="text-gray-900">Signing up your school?</b> Fill in your school&apos;s details and you will make your account
                      as you go. We approve it and start a free 30-day trial.
                    </p>
                    <Link
                      href="/schools"
                      onClick={onClose}
                      className="block w-full rounded-lg py-2.5 text-center text-sm font-semibold text-white hover:opacity-90"
                      style={{ background: "#2563eb" }}
                    >
                      Sign up your school
                    </Link>
                    <p>
                      <b className="text-gray-900">A teacher at a school on Mathrix?</b> Open the invitation email from your school&apos;s admin: its
                      link sets up your account.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Google OAuth */}
                    <button
                      onClick={handleGoogleAuth}
                      className="w-full flex items-center justify-center gap-3 py-2.5 rounded-lg border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors mb-4"
                    >
                      <svg width="18" height="18" viewBox="0 0 48 48">
                        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
                        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
                        <path fill="#FBBC05" d="M10.53 28.59A14.5 14.5 0 019.5 24c0-1.59.28-3.14.76-4.59l-7.98-6.19A23.998 23.998 0 000 24c0 3.77.9 7.35 2.56 10.53l7.97-5.94z"/>
                        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 5.94C6.51 42.62 14.62 48 24 48z"/>
                      </svg>
                      Continue with Google
                    </button>

                    {/* Divider */}
                    <div className="flex items-center gap-3 mb-4">
                      <div className="flex-1 h-px bg-gray-200" />
                      <span className="text-xs text-gray-400">or</span>
                      <div className="flex-1 h-px bg-gray-200" />
                    </div>

                    {/* Form */}
                    <form onSubmit={handleEmailAuth} className="space-y-3">
                      {tab === "signup" && (
                        <div className="relative">
                          <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                          <input type="text" placeholder="Full name" value={fullName} onChange={(e) => setFullName(e.target.value)} className={input} />
                        </div>
                      )}
                      <div className="relative">
                        <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input type="email" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} required className={input} />
                      </div>
                      <div className="relative">
                        <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                          type="password"
                          placeholder="Password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          required
                          minLength={6}
                          className={input}
                        />
                      </div>

                      {tab === "signin" && (
                        <div className="text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setTab("forgot");
                              setError("");
                            }}
                            className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
                          >
                            Forgot password?
                          </button>
                        </div>
                      )}

                      {error && <p className="text-red-500 text-xs px-1">{error}</p>}

                      <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-2.5 rounded-lg text-sm font-semibold text-white transition-all hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2"
                        style={{ background: "#2563eb" }}
                      >
                        {loading && <Loader2 size={16} className="animate-spin" />}
                        {tab === "signup" ? "Create account" : "Sign in"}
                      </button>
                    </form>

                    {tab === "signup" && (
                      <p className="text-[11px] text-gray-400 text-center mt-4">
                        By signing up you agree to our{" "}
                        <a href="/terms" target="_blank" rel="noopener noreferrer" className="text-indigo-500 hover:text-indigo-700 underline">
                          Terms &amp; Conditions
                        </a>{" "}
                        and{" "}
                        <a href="/privacy" target="_blank" rel="noopener noreferrer" className="text-indigo-500 hover:text-indigo-700 underline">
                          Privacy Policy
                        </a>
                        .
                      </p>
                    )}
                    {tab === "signin" && as === "student" && !who && (
                      <p className="text-[11px] text-gray-400 text-center mt-4">
                        At a school on Mathrix? Sign in with the email your teacher invited.
                      </p>
                    )}
                  </>
                )}
              </>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
