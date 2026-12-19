"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  useSendOtpMutation,
  useOtpVerifyMutation,
} from "@/features/auth/authApi";
import { OtpTwofold } from "./otp-twofold/OtpTwofold";

const MAX_ATTEMPTS = 5;

export default function OtpVerifyPopup({
  email,
  onVerified,
  onClosed,
  open = true,
}) {
  const [mounted, setMounted] = useState(false);
  const attemptsLeftRef = useRef(MAX_ATTEMPTS);
  const completedRef = useRef(false);

  const [sendOtp] = useSendOtpMutation();
  const [verifyOtp] = useOtpVerifyMutation();

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) {
      attemptsLeftRef.current = MAX_ATTEMPTS;
      completedRef.current = false;
      return;
    }

    const handleEscape = (e) => {
      if (e.key === "Escape") onClosed?.();
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [open, onClosed]);

  const finishVerified = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    onVerified?.();
  }, [onVerified]);

  const handleVerify = useCallback(
    async (code) => {
      try {
        const res = await verifyOtp({ email, otp: code }).unwrap();
        if (res?.success) {
          attemptsLeftRef.current = MAX_ATTEMPTS;
          return { ok: true, attemptsLeft: MAX_ATTEMPTS };
        }
        attemptsLeftRef.current = Math.max(0, attemptsLeftRef.current - 1);
        return { ok: false, attemptsLeft: attemptsLeftRef.current };
      } catch (err) {
        const status = err?.status;
        const msg = String(err?.data?.message || "").toLowerCase();

        // Expired OTP (419) or exhausted attempts: lock field until user resends
        if (
          status === 419 ||
          msg.includes("expired") ||
          msg.includes("too many")
        ) {
          attemptsLeftRef.current = 0;
          return { ok: false, attemptsLeft: 0 };
        }

        // Invalid code (400 / 401): show seam-open wrong-code beat
        if (status === 400 || status === 401 || status === 404) {
          attemptsLeftRef.current = Math.max(0, attemptsLeftRef.current - 1);
          return { ok: false, attemptsLeft: attemptsLeftRef.current };
        }

        // Network/5xx error: throw so OtpTwofold keeps the digits and offers Retry
        throw err;
      }
    },
    [email, verifyOtp],
  );

  const handleResend = useCallback(async () => {
    const res = await sendOtp({ email }).unwrap();
    if (!res?.success) {
      throw new Error(res?.message || "Could not resend OTP.");
    }
    attemptsLeftRef.current = MAX_ATTEMPTS;
  }, [email, sendOtp]);

  if (!mounted) return null;

  return createPortal(
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {open && (
          <motion.div
            key="otp-twofold-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label="Email OTP verification"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) onClosed?.();
            }}
            className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-md"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: "spring", stiffness: 360, damping: 28 }}
              className="flex items-center justify-center"
            >
              <OtpTwofold
                theme="light"
                accent="#16A34A"
                destination={email}
                resendAfter={60}
                autoFocus
                verify={handleVerify}
                resend={handleResend}
                onVerified={finishVerified}
                onContinue={finishVerified}
                onClose={onClosed}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>,
    document.body,
  );
}
