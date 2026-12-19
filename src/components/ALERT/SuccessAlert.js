"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { Check, X } from "lucide-react";

const EASE_OUT = [0.22, 1, 0.36, 1];

export default function SuccessAlert({ title, text, onClose }) {
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(true);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setOpen(true);
  }, [title, text]);

  const handleClose = () => {
    setOpen(false);
    onClose?.();
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!mounted) return null;

  return createPortal(
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {open && (
          <motion.div
            key="cpccu-success-alert-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cpccu-success-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) handleClose();
            }}
            className="fixed inset-0 z-[230] flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-md"
            style={{
              fontFamily:
                'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 10 }}
              transition={{ type: "spring", stiffness: 380, damping: 25 }}
              className="relative w-full max-w-[390px] overflow-hidden rounded-3xl border border-slate-200/80 bg-white/95 p-6 text-center shadow-2xl shadow-blue-950/20 backdrop-blur-xl sm:p-7"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-20 left-1/2 h-40 w-40 -translate-x-1/2 rounded-full bg-emerald-400/20 blur-3xl"
              />

              <button
                type="button"
                onClick={handleClose}
                aria-label="Close success alert"
                className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B63F6]"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>

              <div className="relative mx-auto mb-4 flex h-16 w-16 items-center justify-center">
                <motion.span
                  aria-hidden="true"
                  initial={{ scale: 0.75, opacity: 0.65 }}
                  animate={{ scale: 1.4, opacity: 0 }}
                  transition={{ duration: 1.1, repeat: 1, ease: "easeOut" }}
                  className="absolute inset-0 rounded-2xl border-2 border-emerald-400/60"
                />
                <motion.div
                  initial={{ scale: 0.6, rotate: -10, opacity: 0 }}
                  animate={{ scale: 1, rotate: 0, opacity: 1 }}
                  transition={{
                    type: "spring",
                    stiffness: 420,
                    damping: 20,
                    delay: 0.04,
                  }}
                  className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-lg shadow-emerald-500/30"
                >
                  <Check aria-hidden="true" className="h-7 w-7" strokeWidth={2.8} />
                </motion.div>
              </div>

              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.24, delay: 0.1, ease: EASE_OUT }}
              >
                <h3
                  id="cpccu-success-title"
                  className="text-xl font-bold tracking-tight text-[#0F172A]"
                >
                  {title || "Success!"}
                </h3>
                {text && (
                  <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                    {text}
                  </p>
                )}
              </motion.div>

              <motion.button
                type="button"
                onClick={handleClose}
                whileTap={{ scale: 0.985 }}
                className="group relative mt-6 inline-flex h-11 w-full items-center justify-center overflow-hidden rounded-full bg-[#0B63F6] text-sm font-semibold text-white shadow-lg shadow-[#0B63F6]/25 transition hover:bg-[#0952D0] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0B63F6]/30"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full"
                />
                <span className="relative">Continue</span>
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>,
    document.body,
  );
}
