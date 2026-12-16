"use client";

import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import Swal from "sweetalert2";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { ArrowRight, Loader2, MailCheck, RefreshCw, X } from "lucide-react";
import {
  useSendOtpMutation,
  useOtpVerifyMutation,
} from "@/features/auth/authApi";

const EASE_OUT = [0.22, 1, 0.36, 1];

export default function OtpVerifyPopup({
  email,
  onVerified,
  onClosed,
  open = true,
}) {
  const OTP_LENGTH = 6; // Can be alphanumeric
  const [otp, setOtp] = useState(Array(OTP_LENGTH).fill(""));
  const [counter, setCounter] = useState(60);
  const [mounted, setMounted] = useState(false);
  const [focusedIdx, setFocusedIdx] = useState(0);
  const [shakeGrid, setShakeGrid] = useState(false);
  const inputsRef = useRef([]);

  const [sendOtp, { isLoading: sendingOtp }] = useSendOtpMutation();
  const [verifyOtp, { isLoading: verifying }] = useOtpVerifyMutation();

  useEffect(() => {
    setMounted(true);
  }, []);

  // Auto-focus first input and support Escape key to close
  useEffect(() => {
    if (!mounted || !open) return;
    const focusTimer = setTimeout(() => {
      inputsRef.current[0]?.focus();
    }, 80);

    const handleEscape = (e) => {
      if (e.key === "Escape") onClosed?.();
    };
    window.addEventListener("keydown", handleEscape);
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [mounted, open, onClosed]);

  // Countdown timer
  useEffect(() => {
    if (!open) return;
    let timer;
    if (counter > 0) timer = setTimeout(() => setCounter(counter - 1), 1000);
    return () => clearTimeout(timer);
  }, [counter, open]);

  // Handle single input change
  const handleChange = (value, idx) => {
    if (!/^[a-zA-Z0-9]*$/.test(value)) return; // Only alphanumeric
    const newOtp = [...otp];
    newOtp[idx] = value.slice(-1); // Only last char
    setOtp(newOtp);
    if (value && idx < OTP_LENGTH - 1) inputsRef.current[idx + 1]?.focus();
  };

  // Handle backspace navigation and Enter submit
  const handleKeyDown = (e, idx) => {
    if (e.key === "Backspace" && !otp[idx] && idx > 0) {
      inputsRef.current[idx - 1]?.focus();
    } else if (e.key === "ArrowLeft" && idx > 0) {
      inputsRef.current[idx - 1]?.focus();
    } else if (e.key === "ArrowRight" && idx < OTP_LENGTH - 1) {
      inputsRef.current[idx + 1]?.focus();
    } else if (e.key === "Enter") {
      e.preventDefault();
      handleVerify();
    }
  };

  // Handle paste
  const handlePaste = (e) => {
    e.preventDefault();
    const pasteData = e.clipboardData
      .getData("text")
      .slice(0, OTP_LENGTH)
      .replace(/[^a-zA-Z0-9]/g, "");
    const newOtp = Array(OTP_LENGTH).fill("");
    pasteData.split("").forEach((char, idx) => (newOtp[idx] = char));
    setOtp(newOtp);
    const nextIdx =
      pasteData.length >= OTP_LENGTH ? OTP_LENGTH - 1 : pasteData.length;
    inputsRef.current[nextIdx]?.focus();
  };

  // Verify OTP
  const handleVerify = async () => {
    const code = otp.join("");
    if (code.length !== OTP_LENGTH) {
      setShakeGrid(true);
      setTimeout(() => setShakeGrid(false), 380);
      Swal.fire("Error", `Please enter all ${OTP_LENGTH} characters`, "error");
      return;
    }

    const res = await verifyOtp({ email, otp: code });
    if (res?.data?.success) {
      Swal.fire({
        title: "Success",
        text: "OTP Verified Successfully! Please login to continue.",
        icon: "success",
        confirmButtonText: "Go to Login",
      }).then(() => {
        onVerified();
      });
    } else {
      setShakeGrid(true);
      setTimeout(() => setShakeGrid(false), 380);
      Swal.fire("Invalid OTP", res?.error?.data?.message || "Try again", "error");
    }
  };

  // Resend OTP
  const handleResend = async () => {
    const res = await sendOtp({ email });
    if (res?.data?.success) {
      Swal.fire("OTP Sent", "A new OTP has been sent to your email.", "success");
      setCounter(60);
      setOtp(Array(OTP_LENGTH).fill(""));
      inputsRef.current[0]?.focus();
    } else {
      Swal.fire("Error", "Could not resend OTP.", "error");
    }
  };

  if (!mounted) return null;

  const filledCount = otp.filter(Boolean).length;
  const isComplete = filledCount === OTP_LENGTH;

  return createPortal(
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {open && (
          <motion.div
            key="otp-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="otp-modal-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) onClosed?.();
            }}
            className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-md"
            style={{
              fontFamily:
                'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
            }}
          >
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 18 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 12 }}
          transition={{ type: "spring", stiffness: 360, damping: 28 }}
          className="relative w-full max-w-[440px] rounded-3xl border border-slate-200/80 bg-white/95 p-6 text-center shadow-2xl shadow-blue-950/20 backdrop-blur-xl sm:p-8"
        >
          <button
            type="button"
            onClick={onClosed}
            aria-label="Close OTP verification"
            className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B63F6] active:scale-90"
          >
            <X aria-hidden="true" className="h-5 w-5" strokeWidth={2} />
          </button>

          <motion.div
            initial={{ scale: 0.75, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{
              type: "spring",
              stiffness: 420,
              damping: 22,
              delay: 0.06,
            }}
            className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-blue-100 bg-blue-50 text-[#0B63F6] shadow-xs"
          >
            <MailCheck aria-hidden="true" className="h-7 w-7" strokeWidth={2} />
          </motion.div>

          <h2
            id="otp-modal-title"
            className="text-2xl font-bold tracking-tight text-[#0F172A]"
          >
            Verify Your Email
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-[#64748B]">
            Enter the {OTP_LENGTH}-character code sent to{" "}
            <span className="mt-1 inline-block break-all rounded-lg bg-slate-100 px-2.5 py-0.5 font-semibold text-[#0F172A]">
              {email}
            </span>
          </p>

          <motion.div
            animate={shakeGrid ? { x: [0, -7, 7, -5, 5, 0] } : { x: 0 }}
            transition={{ duration: 0.34, ease: "easeInOut" }}
            onPaste={handlePaste}
            className="mt-6 grid grid-cols-6 gap-2 sm:gap-2.5"
          >
            {otp.map((char, idx) => {
              const isActive = focusedIdx === idx;
              const isFilled = Boolean(char);
              return (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{
                    opacity: 1,
                    y: isActive ? -2 : 0,
                    scale: isFilled ? [1, 1.06, 1] : 1,
                  }}
                  transition={{
                    opacity: { duration: 0.2, delay: 0.05 + idx * 0.03 },
                    y: { type: "spring", stiffness: 450, damping: 26 },
                    scale: { duration: 0.18 },
                  }}
                >
                  <input
                    type="text"
                    inputMode="text"
                    autoComplete={idx === 0 ? "one-time-code" : "off"}
                    aria-label={`Verification code character ${idx + 1}`}
                    maxLength={1}
                    value={char}
                    ref={(el) => (inputsRef.current[idx] = el)}
                    onFocus={() => setFocusedIdx(idx)}
                    onChange={(e) => handleChange(e.target.value, idx)}
                    onKeyDown={(e) => handleKeyDown(e, idx)}
                    className={`h-12 w-full rounded-xl border text-center font-mono text-lg font-bold tracking-wider outline-none transition-all duration-150 sm:h-14 sm:text-xl ${
                      isActive
                        ? "border-[#0B63F6] bg-white text-[#0F172A] shadow-[0_6px_18px_-6px_rgba(11,99,246,0.35)] ring-4 ring-[#0B63F6]/15"
                        : isFilled
                          ? "border-blue-300 bg-blue-50/50 text-[#0F172A]"
                          : "border-[#E2E8F0] bg-slate-50/60 text-[#0F172A] hover:border-slate-300 hover:bg-white"
                    }`}
                  />
                </motion.div>
              );
            })}
          </motion.div>

          <motion.button
            type="button"
            onClick={handleVerify}
            disabled={verifying}
            whileTap={{ scale: 0.985 }}
            className="group relative mt-6 inline-flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-full bg-[#0B63F6] text-sm font-semibold text-white shadow-lg shadow-[#0B63F6]/25 transition hover:bg-[#0952D0] hover:shadow-xl hover:shadow-[#0B63F6]/30 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0B63F6]/30 disabled:cursor-not-allowed disabled:opacity-70"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full"
            />
            {verifying ? (
              <span className="relative inline-flex items-center gap-2">
                <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
                Verifying...
              </span>
            ) : (
              <span className="relative inline-flex items-center gap-2">
                Verify OTP
                <ArrowRight
                  aria-hidden="true"
                  className={`h-4 w-4 transition-transform duration-200 ${
                    isComplete ? "translate-x-0.5" : "group-hover:translate-x-0.5"
                  }`}
                />
              </span>
            )}
          </motion.button>

          <div className="mt-5 flex items-center justify-center gap-1.5 text-sm text-[#64748B]">
            <AnimatePresence mode="wait" initial={false}>
              {counter > 0 ? (
                <motion.span
                  key="countdown"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.15, ease: EASE_OUT }}
                  className="inline-flex items-center gap-1.5"
                >
                  Resend code in{" "}
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 font-semibold tabular-nums text-[#0F172A]">
                    {counter}s
                  </span>
                </motion.span>
              ) : (
                <motion.button
                  key="resend"
                  type="button"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.15, ease: EASE_OUT }}
                  onClick={handleResend}
                  disabled={sendingOtp}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 font-semibold text-[#0B63F6] transition hover:bg-blue-50 hover:text-[#0952D0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B63F6] disabled:cursor-wait disabled:opacity-60"
                >
                  <RefreshCw
                    aria-hidden="true"
                    className={`h-3.5 w-3.5 ${sendingOtp ? "animate-spin" : ""}`}
                  />
                  {sendingOtp ? "Sending..." : "Resend OTP"}
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>,
    document.body,
  );
}
