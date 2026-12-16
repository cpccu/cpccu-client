"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Loader2, Lock, User } from "lucide-react";
import AuthShell from "@/components/LOGINSIGNUP/AuthShell";
import InputBox from "@/components/LOGINSIGNUP/InputBox";
import {
  useLoginMutation,
  useSendPasswordResetLinkMutation,
} from "@/features/auth/authApi";
import { useDispatch, useSelector } from "react-redux";
import { setCredentials } from "@/features/auth/authSlice";
import SuccessAlert from "../ALERT/SuccessAlert";
import ErrorAlert from "../ALERT/ErrorAlert";
import OtpVerifyPopup from "../ALERT/OtpVerifyPopup";
import { useRouter } from "next/navigation";

export default function Login() {
  const router = useRouter();
  const dispatch = useDispatch();
  const authUser = useSelector((state) => state.auth.user);

  const [login, { data, isLoading, isError, isSuccess, error, reset }] =
    useLoginMutation();
  const [
    sendPasswordResetLink,
    {
      data: resetLinkData,
      isLoading: isResetLinkLoading,
      isError: isResetLinkError,
      isSuccess: isResetLinkSuccess,
      error: resetLinkError,
      reset: resetPasswordLinkRequest,
    },
  ] = useSendPasswordResetLinkMutation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [resetValidationError, setResetValidationError] = useState("");
  const [showOtpPopup, setShowOtpPopup] = useState(false);
  const [verificationSuccess, setVerificationSuccess] = useState(false);

  // Redirect if already logged in
  useEffect(() => {
    if (authUser?._id) {
      router.push(`/profile/${authUser?.uniID || authUser._id}`);
    }
  }, [authUser, router]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const userData = { email, password };
      const response = await login(userData).unwrap();

      dispatch(
        setCredentials({
          user: response.data.user,
        }),
      );

      router.push(
        `/profile/${response.data.user?.uniID || response.data.user._id}`,
      );
    } catch (err) {
      console.error("Login failed:", err);
      const data = err?.data || err?.originalError || {};
      const isEmailNotVerified =
        Array.isArray(data?.errors) &&
        data.errors.some((item) => item?.code === "EMAIL_NOT_VERIFIED");

      if (isEmailNotVerified) {
        // Account exists but email verification is incomplete. Reuse the
        // existing OTP verification popup so the user can finish verifying.
        // No credentials are stored and no redirect happens.
        setShowOtpPopup(true);
      }
    }
  };

  const handlePasswordReset = async () => {
    setResetValidationError("");

    if (!email.trim()) {
      setResetValidationError(
        "Enter your email first so we can send the reset link.",
      );
      return;
    }

    try {
      await sendPasswordResetLink({ email: email.trim() }).unwrap();
    } catch (err) {
      console.error("Password reset email failed:", err);
    }
  };

  useEffect(() => {
    if (isSuccess || isError) {
      const timer = setTimeout(() => {
        reset();
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [isSuccess, isError, reset]);

  useEffect(() => {
    if (verificationSuccess) {
      const timer = setTimeout(() => {
        setVerificationSuccess(false);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [verificationSuccess]);

  useEffect(() => {
    if (isResetLinkSuccess || isResetLinkError || resetValidationError) {
      const timer = setTimeout(() => {
        resetPasswordLinkRequest();
        setResetValidationError("");
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [
    isResetLinkSuccess,
    isResetLinkError,
    resetValidationError,
    resetPasswordLinkRequest,
  ]);

  return (
    <AuthShell activeTab="login">
      <div className="mt-7">
        <h2 className="mb-1.5 text-2xl font-bold text-[#0F172A]">
          Welcome Back!
        </h2>
        <p className="mb-6 text-sm text-[#64748B]">
          Sign in to continue your journey
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.04 }}
        >
          <InputBox
            type="text"
            title="Email or Student ID"
            id="userMail"
            placeholder="Email or Student ID"
            icon={User}
            maxLength={254}
            data={email}
            setData={setEmail}
            autoComplete="username"
          />
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.09 }}
        >
          <InputBox
            type="password"
            title="Password"
            id="userPass"
            placeholder="Password"
            icon={Lock}
            data={password}
            setData={setPassword}
            autoComplete="current-password"
          />
        </motion.div>

        <div className="flex items-center justify-end py-0.5">
          <button
            type="button"
            onClick={handlePasswordReset}
            disabled={isResetLinkLoading}
            className="rounded-md text-sm font-semibold text-[#0B63F6] transition hover:text-[#2563EB] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B63F6] focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-70"
          >
            {isResetLinkLoading
              ? "Sending reset link..."
              : "Forgot Password?"}
          </button>
        </div>

        <motion.button
          type="submit"
          disabled={isLoading}
          whileTap={{ scale: 0.985 }}
          className="group relative mt-1 inline-flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-full bg-[#0B63F6] text-sm font-semibold text-white shadow-lg shadow-[#0B63F6]/25 transition hover:bg-[#0952D0] hover:shadow-xl hover:shadow-[#0B63F6]/30 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0B63F6]/30 disabled:cursor-not-allowed disabled:opacity-70"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full"
          />
          {isLoading ? (
            <span className="relative inline-flex items-center gap-2">
              <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
              Signing in...
            </span>
          ) : (
            <span className="relative inline-flex items-center gap-2">
              Sign In
              <ArrowRight
                aria-hidden="true"
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
              />
            </span>
          )}
        </motion.button>
      </form>

      <p className="mt-6 text-center text-sm text-[#475569]">
        Don&apos;t have an account?{" "}
        <Link
          href="/signup"
          className="rounded font-semibold text-[#0B63F6] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B63F6] focus-visible:ring-offset-2"
        >
          Register
        </Link>
      </p>

      {isError && !showOtpPopup && (
        <ErrorAlert
          title="Login failed!"
          text={
            error?.data?.message ||
            "Please check your credentials and try again."
          }
        />
      )}
      {isSuccess && (
        <SuccessAlert title={data?.message || "Login successful!"} />
      )}
      {showOtpPopup && (
        <OtpVerifyPopup
          email={email}
          onVerified={() => {
            setShowOtpPopup(false);
            setVerificationSuccess(true);
          }}
          onClosed={() => setShowOtpPopup(false)}
        />
      )}
      {verificationSuccess && (
        <SuccessAlert title="Email verified successfully! Please log in to continue." />
      )}
      {resetValidationError && (
        <ErrorAlert title="Email required" text={resetValidationError} />
      )}
      {isResetLinkError && (
        <ErrorAlert
          title="Reset email failed!"
          text={resetLinkError?.data?.message || "Please try again."}
        />
      )}
      {isResetLinkSuccess && (
        <SuccessAlert title={resetLinkData?.message || "Reset link sent!"} />
      )}
    </AuthShell>
  );
}
