"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";

const EASE_OUT = [0.22, 1, 0.36, 1];
const AUTO_REDIRECT_MS = 1800;

export default function LoginSuccessPopup({
  open,
  user,
  message,
  onContinue,
}) {
  const [mounted, setMounted] = useState(false);
  const completedRef = useRef(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) {
      completedRef.current = false;
      return;
    }

    const timer = setTimeout(() => {
      if (!completedRef.current) {
        completedRef.current = true;
        onContinue?.();
      }
    }, AUTO_REDIRECT_MS);

    return () => clearTimeout(timer);
  }, [open, onContinue]);

  const handleContinueClick = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    onContinue?.();
  };

  if (!mounted) return null;

  const firstName = user?.fullName?.trim()?.split(/\s+/)[0] || "";
  const identifier = user?.uniID ? `ID: ${user.uniID}` : user?.email || "";

  return createPortal(
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {open && (
          <motion.div
            key="login-success-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="login-success-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[220] flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-md"
            style={{
              fontFamily:
                'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: "spring", stiffness: 360, damping: 26 }}
              className="relative w-full max-w-[400px] overflow-hidden rounded-3xl border border-slate-200/80 bg-white/95 p-7 text-center shadow-2xl shadow-blue-950/20 backdrop-blur-xl sm:p-8"
            >
              {/* Soft celebratory ambient glow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-20 left-1/2 h-44 w-44 -translate-x-1/2 rounded-full bg-emerald-400/20 blur-3xl"
              />

              {/* Animated Checkmark Badge with Pulse Ring */}
              <div className="relative mx-auto mb-5 flex h-20 w-20 items-center justify-center">
                <motion.span
                  aria-hidden="true"
                  initial={{ scale: 0.7, opacity: 0.7 }}
                  animate={{ scale: 1.45, opacity: 0 }}
                  transition={{
                    duration: 1.2,
                    repeat: Infinity,
                    ease: "easeOut",
                  }}
                  className="absolute inset-0 rounded-full border-2 border-emerald-400/60"
                />
                <motion.div
                  initial={{ scale: 0.5, rotate: -12, opacity: 0 }}
                  animate={{ scale: 1, rotate: 0, opacity: 1 }}
                  transition={{
                    type: "spring",
                    stiffness: 420,
                    damping: 20,
                    delay: 0.05,
                  }}
                  className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-lg shadow-emerald-500/30"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    className="h-8 w-8"
                    aria-hidden="true"
                  >
                    <motion.path
                      d="M5 12.5L9.5 17L19 7.5"
                      stroke="currentColor"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{
                        duration: 0.42,
                        delay: 0.16,
                        ease: EASE_OUT,
                      }}
                    />
                  </svg>
                </motion.div>
              </div>

              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.15, ease: EASE_OUT }}
              >
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200/70">
                  <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
                  Authenticated
                </span>

                <h2
                  id="login-success-title"
                  className="mt-3 text-2xl font-bold tracking-tight text-[#0F172A]"
                >
                  {firstName ? `Welcome back, ${firstName}!` : "Login Successful!"}
                </h2>
                <p className="mt-1.5 text-sm text-[#64748B]">
                  {message || "Signed in to your CPCCU account."}
                </p>

                {identifier && (
                  <p className="mt-3 inline-block rounded-xl bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                    {identifier}
                  </p>
                )}
              </motion.div>

              {/* Progress bar + instant continue CTA */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.22, ease: EASE_OUT }}
                className="mt-6"
              >
                <div className="mb-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{
                      duration: AUTO_REDIRECT_MS / 1000,
                      ease: "linear",
                    }}
                    className="h-full origin-left rounded-full bg-gradient-to-r from-[#0B63F6] to-emerald-500"
                  />
                </div>

                <motion.button
                  type="button"
                  onClick={handleContinueClick}
                  whileTap={{ scale: 0.985 }}
                  className="group relative inline-flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-full bg-[#0B63F6] text-sm font-semibold text-white shadow-lg shadow-[#0B63F6]/25 transition hover:bg-[#0952D0] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0B63F6]/30"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full"
                  />
                  <span className="relative">Continue to Profile</span>
                  <ArrowRight
                    aria-hidden="true"
                    className="relative h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                  />
                </motion.button>
              </motion.div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>,
    document.body,
  );
}
