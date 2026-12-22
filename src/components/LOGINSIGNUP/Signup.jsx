"use client";

import Link from "next/link";
import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { useDispatch } from "react-redux";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Hash,
  IdCard,
  Loader2,
  Lock,
  Mail,
  User,
} from "lucide-react";
import AuthShell from "@/components/LOGINSIGNUP/AuthShell";
import InputBox from "@/components/LOGINSIGNUP/InputBox";
import {
  useRegisterMutation,
  useLoginMutation,
} from "@/features/auth/authApi";
import { setCredentials } from "@/features/auth/authSlice";
import ErrorAlert from "../ALERT/ErrorAlert";
import SuccessAlert from "../ALERT/SuccessAlert";
import OtpVerifyPopup from "../ALERT/OtpVerifyPopup";
import LoginSuccessPopup from "../ALERT/LoginSuccessPopup";
import PasswordStrength from "@/components/LOGINSIGNUP/PasswordStrength";
import { validatePassword } from "@/lib/password-validation";
import {
  isValidStudentId,
  detectScientificNotation,
  normalizeStudentId,
} from "@/lib/id-validation";

import {
  hasAngleBrackets,
  isValidEmail,
  PASSWORD_MAX_LENGTH,
} from "@/lib/input-validation";

export default function Signup() {
  const router = useRouter();
  const dispatch = useDispatch();
  const [register, { isLoading, isError, error, reset }] =
    useRegisterMutation();
  const [login] = useLoginMutation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [fullName, setFullName] = useState("");
  const [uniID, setUniID] = useState("");
  const [batch, setBatch] = useState("");
  const [showOtpPopup, setShowOtpPopup] = useState(false);
  const [alertPopup, setAlertPopup] = useState(null);
  const [emailFieldError, setEmailFieldError] = useState("");
  const [uniIDFieldError, setUniIDFieldError] = useState("");
  const [batchFieldError, setBatchFieldError] = useState("");
  const [autoLoginState, setAutoLoginState] = useState(null);
  const [fallbackVerifiedNotice, setFallbackVerifiedNotice] = useState(false);
  const isCompletingAuthRef = useRef(false);

  const handleUniIDChange = (raw) => {
    const rawStr = String(raw || "");
    const digitsOnly = rawStr.replace(/\D/g, "");
    setUniID(digitsOnly);

    if (/\D/.test(rawStr)) {
      setUniIDFieldError("Numbers only (6–20 digits).");
      return;
    }

    setUniIDFieldError("");
  };

  const handleBatchChange = (raw) => {
    const digitsOnly = String(raw || "").replace(/\D/g, "");
    setBatch(digitsOnly);

    if (/\D/.test(String(raw || ""))) {
      setBatchFieldError("Numbers only (e.g., 60).");
      return;
    }

    if (digitsOnly && Number(digitsOnly) <= 0) {
      setBatchFieldError("Enter a valid batch number.");
      return;
    }

    setBatchFieldError("");
  };

  const handleEmailBlur = () => {
    const trimmed = email.trim();
    if (!trimmed) {
      setEmailFieldError("Email address is required.");
      return;
    }
    if (!isValidEmail(trimmed)) {
      setEmailFieldError("Please enter a valid email address.");
      return;
    }
    setEmailFieldError("");
  };

  const handleUniIDBlur = () => {
    if (!uniID.trim()) {
      setUniIDFieldError("Student ID is required.");
      return;
    }
    if (detectScientificNotation(uniID)) {
      setUniIDFieldError(
        "Student ID is in scientific notation. Please enter the full number.",
      );
      return;
    }
    if (!isValidStudentId(uniID)) {
      setUniIDFieldError(
        "Student ID must be digits only (6–20 characters, no symbols or spaces).",
      );
      return;
    }
    setUniIDFieldError("");
  };

  const handleBatchBlur = () => {
    const trimmed = batch.trim();
    if (!trimmed) {
      setBatchFieldError("Batch number is required.");
      return;
    }
    if (!/^\d+$/.test(trimmed) || Number(trimmed) <= 0) {
      setBatchFieldError(
        "You have entered an invalid batch number (numbers only, e.g., 60).",
      );
      return;
    }
    setBatchFieldError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAlertPopup(null);
    setEmailFieldError("");
    setUniIDFieldError("");
    setBatchFieldError("");
    reset();

    const trimmedName = fullName.trim();
    if (!trimmedName) {
      setAlertPopup({
        variant: "warning",
        title: "Full Name Required",
        text: "Please enter your full name to create your CPCCU account.",
      });
      return;
    }
    if (trimmedName.length < 2 || hasAngleBrackets(trimmedName)) {
      setAlertPopup({
        variant: "warning",
        title: "Invalid Full Name",
        text: "Full name must be at least 2 characters and cannot contain < or > characters.",
      });
      return;
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !isValidEmail(trimmedEmail)) {
      setEmailFieldError("Please enter a valid email address.");
      setAlertPopup({
        variant: "error",
        title: "Invalid Email Address",
        text: "Please enter a valid email address (for example, name@example.com).",
      });
      return;
    }

    const normalizedUni = normalizeStudentId(uniID);
    if (!normalizedUni) {
      setUniIDFieldError("Student ID is required.");
      setAlertPopup({
        variant: "warning",
        title: "City University ID Required",
        text: "Please enter your City University Student ID (6–20 digits).",
      });
      return;
    }
    if (detectScientificNotation(uniID)) {
      setUniIDFieldError("Student ID cannot be in scientific notation.");
      setAlertPopup({
        variant: "error",
        title: "Invalid City University ID",
        text: "University ID cannot be in scientific notation. Please enter the full ID.",
      });
      return;
    }
    if (!isValidStudentId(uniID)) {
      setUniIDFieldError(
        "Student ID must be 6–20 digits only (no symbols or spaces).",
      );
      setAlertPopup({
        variant: "error",
        title: "Invalid City University ID",
        text: "University ID must contain digits only (6–20 numbers, no letters, symbols, or spaces).",
      });
      return;
    }

    const trimmedBatch = String(batch).trim();
    if (!trimmedBatch) {
      setBatchFieldError("Batch number is required.");
      setAlertPopup({
        variant: "warning",
        title: "Batch Number Required",
        text: "Please enter your batch number using digits only (for example, 60).",
      });
      return;
    }
    if (!/^\d+$/.test(trimmedBatch) || Number(trimmedBatch) <= 0) {
      setBatchFieldError("Invalid batch number. Numbers only.");
      setAlertPopup({
        variant: "error",
        title: "Invalid Batch Number",
        text: "You have entered an invalid batch number. Please enter numbers only (e.g., 60).",
      });
      return;
    }

    const passwordValidation = validatePassword(password);
    if (!passwordValidation.isValid) {
      setAlertPopup({
        variant: "warning",
        title: "Weak Password",
        text: `Please strengthen your password. Missing: ${passwordValidation.errors.join(", ")}.`,
      });
      return;
    }

    if (password !== confirmPass) {
      setAlertPopup({
        variant: "warning",
        title: "Passwords Do Not Match",
        text: "Your password and confirm password do not match. Please enter the exact same password in both fields.",
      });
      return;
    }

    try {
      const userData = {
        email: trimmedEmail,
        password,
        confirm_password: confirmPass,
        fullName: fullName.trim(),
        uniID: normalizedUni,
        batch: trimmedBatch,
      };
      await register(userData).unwrap();
      setShowOtpPopup(true);
    } catch (err) {
      console.error("Registration failed:", err);
      const data = err?.data || err?.originalError || {};
      const rawErrors = data.errors;

      let emailMsg = "";
      let uniMsg = "";
      let batchMsg = "";

      if (Array.isArray(rawErrors)) {
        emailMsg = rawErrors.find((item) => item?.field === "email")?.message || "";
        uniMsg = rawErrors.find((item) => item?.field === "uniID")?.message || "";
        batchMsg = rawErrors.find((item) => item?.field === "batch")?.message || "";
      } else if (rawErrors && typeof rawErrors === "object") {
        emailMsg = rawErrors.email || "";
        uniMsg = rawErrors.uniID || "";
        batchMsg = rawErrors.batch || "";
      }

      if (!emailMsg && typeof data.message === "string" && data.message.toLowerCase().includes("email")) {
        emailMsg = data.message;
      }
      if (!uniMsg && typeof data.message === "string" && (data.message.toLowerCase().includes("uni") || data.message.toLowerCase().includes("student id"))) {
        uniMsg = data.message;
      }
      if (!batchMsg && typeof data.message === "string" && data.message.toLowerCase().includes("batch")) {
        batchMsg = data.message;
      }

      if (emailMsg) setEmailFieldError(emailMsg);
      if (uniMsg) setUniIDFieldError(uniMsg);
      if (batchMsg) setBatchFieldError(batchMsg);

      const detailedMessage =
        [emailMsg, uniMsg, batchMsg].filter(Boolean).join(" ") ||
        data.message ||
        "Please check your details and try again.";

      setAlertPopup({
        variant: "error",
        title: "Registration Failed",
        text: detailedMessage,
      });
    }
  };

  const completeAutoLogin = useCallback(() => {
    if (!autoLoginState?.user || isCompletingAuthRef.current) return;
    isCompletingAuthRef.current = true;
    const verifiedUser = autoLoginState.user;

    dispatch(
      setCredentials({
        user: verifiedUser,
      }),
    );

    router.push(`/profile/${verifiedUser?.uniID || verifiedUser._id}`);
  }, [autoLoginState, dispatch, router]);

  const handleOtpVerified = useCallback(async () => {
    setShowOtpPopup(false);
    try {
      const response = await login({
        email: email.trim(),
        password,
      }).unwrap();
      const loggedInUser = response?.data?.user;

      if (loggedInUser) {
        setAutoLoginState({
          user: loggedInUser,
          message: "Account verified and signed in! Welcome to CPCCU.",
        });
        return;
      }
    } catch (err) {
      console.error("Auto-login after OTP verification failed:", err);
    }

    // Fallback if auto-login could not complete automatically
    setFallbackVerifiedNotice(true);
  }, [email, login, password]);

  useEffect(() => {
    if (uniIDFieldError === "Numbers only (6–20 digits).") {
      const t = setTimeout(() => setUniIDFieldError(""), 2500);
      return () => clearTimeout(t);
    }
  }, [uniIDFieldError]);

  useEffect(() => {
    if (!batchFieldError) return;
    if (batchFieldError === "Numbers only (e.g., 60).") {
      const t = setTimeout(() => setBatchFieldError(""), 2500);
      return () => clearTimeout(t);
    }
  }, [batchFieldError]);

  return (
    <AuthShell activeTab="signup">
      <div className="mt-6">
        <h2 className="mb-1 text-2xl font-bold text-[#0F172A]">
          Create Account
        </h2>
        <p className="mb-5 text-sm text-[#64748B]">Sign up to join CPCCU</p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3.5">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, delay: 0.03 }}
        >
          <InputBox
            type="text"
            title="Full Name"
            id="userName"
            placeholder="Enter your full name"
            icon={User}
            maxLength={100}
            data={fullName}
            setData={setFullName}
            autoComplete="name"
          />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, delay: 0.07 }}
          className="flex flex-col gap-1.5"
        >
          <InputBox
            type="email"
            title="Email"
            id="userEmail"
            placeholder="Enter your email"
            icon={Mail}
            maxLength={254}
            data={email}
            setData={(val) => {
              setEmail(val);
              if (emailFieldError) setEmailFieldError("");
            }}
            autoComplete="email"
            invalid={Boolean(emailFieldError)}
            onBlur={handleEmailBlur}
          />
          <AnimatePresence>
            {emailFieldError && (
              <motion.p
                role="alert"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="text-xs font-semibold text-red-600"
              >
                {emailFieldError}
              </motion.p>
            )}
          </AnimatePresence>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, delay: 0.11 }}
          className="grid grid-cols-[1.35fr_1fr] gap-2.5 sm:grid-cols-2 sm:gap-3"
        >
          <div className="flex flex-col gap-1.5">
            <InputBox
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              title="City University ID"
              id="userUniID"
              placeholder="City University ID"
              icon={IdCard}
              maxLength={20}
              compact
              className="text-[13px] sm:text-sm"
              data={uniID}
              setData={handleUniIDChange}
              invalid={Boolean(uniIDFieldError)}
              onBlur={handleUniIDBlur}
            />
            <AnimatePresence>
              {uniIDFieldError && (
                <motion.p
                  role="alert"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="text-xs font-semibold text-red-600"
                >
                  {uniIDFieldError}
                </motion.p>
              )}
            </AnimatePresence>
          </div>
          <div className="flex flex-col gap-1.5">
            <InputBox
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              title="Batch No."
              id="userBatch"
              placeholder="Batch No."
              icon={Hash}
              maxLength={6}
              compact
              className="text-[13px] sm:text-sm"
              data={batch}
              setData={handleBatchChange}
              invalid={Boolean(batchFieldError)}
              onBlur={handleBatchBlur}
            />
            <AnimatePresence>
              {batchFieldError && (
                <motion.p
                  role="alert"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="text-xs font-semibold text-red-600"
                >
                  {batchFieldError}
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, delay: 0.15 }}
          className="flex flex-col gap-2"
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
            autoComplete="new-password"
            invalid={password.length > 0 && !validatePassword(password).isValid}
          />
          <PasswordStrength password={password} />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, delay: 0.19 }}
          className="flex flex-col gap-1.5"
        >
          <InputBox
            type="password"
            title="Confirm Password"
            id="userConfirmPass"
            placeholder="Confirm Password"
            icon={Lock}
            maxLength={PASSWORD_MAX_LENGTH}
            data={confirmPass}
            setData={setConfirmPass}
            autoComplete="new-password"
            invalid={confirmPass.length > 0 && password !== confirmPass}
          />
          <AnimatePresence>
            {confirmPass && password !== confirmPass && (
              <motion.p
                role="alert"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="text-xs font-semibold text-red-600"
              >
                Passwords do not match.
              </motion.p>
            )}
          </AnimatePresence>
        </motion.div>

        <motion.button
          type="submit"
          disabled={isLoading}
          whileTap={{ scale: 0.985 }}
          className="group relative mt-1 inline-flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-[#0B63F6] text-sm font-semibold text-white shadow-lg shadow-[#0B63F6]/25 transition hover:bg-[#0952D0] hover:shadow-xl hover:shadow-[#0B63F6]/30 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0B63F6]/30 disabled:cursor-not-allowed disabled:opacity-70"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full"
          />
          {isLoading ? (
            <span className="relative inline-flex items-center gap-2">
              <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
              Signing Up...
            </span>
          ) : (
            <span className="relative inline-flex items-center gap-2">
              Sign Up
              <ArrowRight
                aria-hidden="true"
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
              />
            </span>
          )}
        </motion.button>
      </form>

      <p className="mt-6 text-center text-sm text-[#475569]">
        Already have an account?{" "}
        <Link
          href="/login"
          className="rounded font-semibold text-[#0B63F6] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B63F6] focus-visible:ring-offset-2"
        >
          Login
        </Link>
      </p>

      {alertPopup && (
        <ErrorAlert
          variant={alertPopup.variant}
          title={alertPopup.title}
          text={alertPopup.text}
          onClose={() => {
            setAlertPopup(null);
            if (isError) reset();
          }}
        />
      )}

      <OtpVerifyPopup
        open={showOtpPopup}
        email={email.trim()}
        onVerified={handleOtpVerified}
        onClosed={() => setShowOtpPopup(false)}
      />

      <LoginSuccessPopup
        open={Boolean(autoLoginState)}
        user={autoLoginState?.user}
        message={autoLoginState?.message}
        onContinue={completeAutoLogin}
      />

      {fallbackVerifiedNotice && (
        <SuccessAlert
          title="Email Verified!"
          text="Your email is verified. Please sign in to continue."
          onClose={() => {
            setFallbackVerifiedNotice(false);
            router.push("/login");
          }}
        />
      )}
    </AuthShell>
  );
}
