"use client";

import Link from "next/link";
import { useState, useEffect, useCallback, useRef } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Loader2, Lock, User } from "lucide-react";
import AuthShell from "@/components/LOGINSIGNUP/AuthShell";
import InputBox from "@/components/LOGINSIGNUP/InputBox";
import {
  useLoginMutation,
  useSendPasswordResetLinkMutation,
} from "@/features/auth/authApi";
import {
  isSafeAuthIdentifier,
  isValidEmail,
  PASSWORD_MAX_LENGTH,
} from "@/lib/input-validation";
import { useDispatch, useSelector } from "react-redux";
import { setCredentials } from "@/features/auth/authSlice";
import SuccessAlert from "../ALERT/SuccessAlert";
import ErrorAlert from "../ALERT/ErrorAlert";
import OtpVerifyPopup from "../ALERT/OtpVerifyPopup";
import LoginSuccessPopup from "../ALERT/LoginSuccessPopup";
import { useRouter } from "next/navigation";

export default function Login() {
  const router = useRouter();
  const dispatch = useDispatch();
  const authUser = useSelector((state) => state.auth.user);

  const [login, { isLoading, reset }] = useLoginMutation();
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
  const [alertPopup, setAlertPopup] = useState(null);
  const [showOtpPopup, setShowOtpPopup] = useState(false);
  const [verificationSuccess, setVerificationSuccess] = useState(false);
  const [loginSuccessState, setLoginSuccessState] = useState(null);
  const isCompletingLoginRef = useRef(false);

  // Redirect if already logged in (skip while login success popup is finishing)
  useEffect(() => {
    if (authUser?._id && !loginSuccessState && !isCompletingLoginRef.current) {
      router.push(`/profile/${authUser?.uniID || authUser._id}`);
    }
  }, [authUser, router, loginSuccessState]);

  const completeLoginRedirect = useCallback(() => {
    if (!loginSuccessState?.user || isCompletingLoginRef.current) return;
    isCompletingLoginRef.current = true;
    const loggedInUser = loginSuccessState.user;

    dispatch(
      setCredentials({
        user: loggedInUser,
      }),
    );

    router.push(`/profile/${loggedInUser?.uniID || loggedInUser._id}`);
  }, [dispatch, loginSuccessState, router]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isCompletingLoginRef.current || loginSuccessState) return;
    setAlertPopup(null);

    if (!email.trim() || !password) {
      setAlertPopup({
        variant: "warning",
        title: "Missing Credentials",
        text: "Please enter your email or Student ID and password to sign in.",
      });
      return;
    }

    if (!isSafeAuthIdentifier(email)) {
      setAlertPopup({
        variant: "warning",
        title: "Invalid Email or Student ID",
        text: "Please enter a valid email address or Student ID.",
      });
      return;
    }

    try {
      const userData = { email: email.trim(), password };
      const response = await login(userData).unwrap();
      const loggedInUser = response?.data?.user;

      if (loggedInUser) {
        setLoginSuccessState({
          user: loggedInUser,
          message: response?.message || "Login successful!",
        });
      }
    } catch (err) {
      console.error("Login failed:", err);
      const errData = err?.data || err?.originalError || {};
      const isEmailNotVerified =
        Array.isArray(errData?.errors) &&
        errData.errors.some((item) => item?.code === "EMAIL_NOT_VERIFIED");

      if (isEmailNotVerified) {
        // Account exists but email verification is incomplete. Reuse the
        // existing OTP verification popup so the user can finish verifying.
        setShowOtpPopup(true);
        return;
      }

      const status = err?.status;
      const serverMsg = String(errData?.message || "");
      if (status === 429) {
        setAlertPopup({
          variant: "warning",
          title: "Too Many Attempts",
          text:
            serverMsg ||
            "You have made too many login attempts. Please wait a moment and try again.",
        });
      } else if (
        status === 401 ||
        serverMsg.toLowerCase().includes("invalid credentials")
      ) {
        setAlertPopup({
          variant: "error",
          title: "Incorrect Email or Password",
          text: "The email or password you entered is incorrect. Please double-check your credentials or click 'Forgot Password?' to reset it.",
        });
      } else {
        setAlertPopup({
          variant: "error",
          title: "Login Failed",
          text: serverMsg || "Please check your credentials and try again.",
        });
      }
    }
  };

  const handleOtpVerifiedAutoLogin = useCallback(async () => {
    setShowOtpPopup(false);
    try {
      const response = await login({
        email: email.trim(),
        password,
      }).unwrap();
      const loggedInUser = response?.data?.user;
      if (loggedInUser) {
        setLoginSuccessState({
          user: loggedInUser,
          message: "Email verified and signed in! Welcome back.",
        });
        return;
      }
    } catch (err) {
      console.error("Auto-login after OTP verification failed:", err);
    }
    setVerificationSuccess(true);
  }, [email, login, password]);

  const handlePasswordReset = async () => {
    setAlertPopup(null);

    if (!email.trim()) {
      setAlertPopup({
        variant: "warning",
        title: "Email Required",
        text: "Enter your registered email first so we can send your password reset link.",
      });
      return;
    }

    if (!isValidEmail(email)) {
      setAlertPopup({
        variant: "warning",
        title: "Invalid Email Address",
        text: "Enter a valid registered email address to receive your password reset link.",
      });
      return;
    }

    try {
      await sendPasswordResetLink({ email: email.trim() }).unwrap();
    } catch (err) {
      console.error("Password reset email failed:", err);
    }
  };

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

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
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
            maxLength={PASSWORD_MAX_LENGTH}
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

      {alertPopup && !showOtpPopup && (
        <ErrorAlert
          variant={alertPopup.variant}
          title={alertPopup.title}
          text={alertPopup.text}
          onClose={() => {
            setAlertPopup(null);
            reset();
          }}
        />
      )}

      <LoginSuccessPopup
        open={Boolean(loginSuccessState)}
        user={loginSuccessState?.user}
        message={loginSuccessState?.message}
        onContinue={completeLoginRedirect}
      />

      <OtpVerifyPopup
        open={showOtpPopup}
        email={email.trim()}
        onVerified={handleOtpVerifiedAutoLogin}
        onClosed={() => setShowOtpPopup(false)}
      />

      {verificationSuccess && (
        <SuccessAlert
          title="Email Verified!"
          text="Your email has been verified. Please sign in to continue."
          onClose={() => setVerificationSuccess(false)}
        />
      )}

      {isResetLinkError && (
        <ErrorAlert
          title="Reset Email Failed"
          text={
            resetLinkError?.data?.message ||
            "Could not send password reset email. Please try again."
          }
          onClose={() => resetPasswordLinkRequest()}
        />
      )}

      {isResetLinkSuccess && (
        <SuccessAlert
          title="Reset Link Sent!"
          text={
            resetLinkData?.message ||
            "Check your email inbox for instructions to reset your password."
          }
          onClose={() => resetPasswordLinkRequest()}
        />
      )}
    </AuthShell>
  );
}
