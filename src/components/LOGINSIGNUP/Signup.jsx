"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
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
import { useRegisterMutation } from "@/features/auth/authApi";
import ErrorAlert from "../ALERT/ErrorAlert";
import OtpVerifyPopup from "../ALERT/OtpVerifyPopup";
import PasswordStrength from "@/components/LOGINSIGNUP/PasswordStrength";
import { validatePassword } from "@/lib/password-validation";
import {
  isValidStudentId,
  detectScientificNotation,
  normalizeStudentId,
} from "@/lib/id-validation";

export default function Signup() {
  const router = useRouter();
  const [register, { isLoading, isError, isSuccess, error, reset }] =
    useRegisterMutation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [fullName, setFullName] = useState("");
  const [uniID, setUniID] = useState("");
  const [batch, setBatch] = useState("");
  const [showOtpPopup, setShowOtpPopup] = useState(false);
  const [validationError, setValidationError] = useState("");
  const [registeredUserId, setRegisteredUserId] = useState("");
  const [emailFieldError, setEmailFieldError] = useState("");
  const [uniIDFieldError, setUniIDFieldError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setValidationError("");
    setEmailFieldError("");
    setUniIDFieldError("");

    if (password !== confirmPass) {
      setValidationError("Passwords do not match!");
      return;
    }

    const normalizedUni = normalizeStudentId(uniID);
    if (!normalizedUni) {
      setValidationError("University ID is required.");
      return;
    }
    if (detectScientificNotation(uniID)) {
      setValidationError(
        "University ID cannot be in scientific notation. Please re-enter the full ID.",
      );
      return;
    }
    if (!isValidStudentId(uniID)) {
      setValidationError(
        "University ID must be digits only (6–20 characters, no symbols or spaces).",
      );
      return;
    }

    const passwordValidation = validatePassword(password);
    if (!passwordValidation.isValid) {
      setValidationError(
        `Password is too weak: ${passwordValidation.errors.join(", ")}.`,
      );
      return;
    }

    try {
      const userData = {
        email,
        password,
        confirm_password: confirmPass,
        fullName,
        uniID: normalizedUni,
        batch: String(batch).trim(),
      };
      const response = await register(userData).unwrap();
      const userId =
        response?.data?.user?._id ?? response?.data?._id ?? response?._id;
      if (!userId) {
        console.warn(
          "Registration succeeded but user ID was missing from response.",
        );
      }
      setRegisteredUserId(userId || "");
      setShowOtpPopup(true);
    } catch (err) {
      console.error("Registration failed:", err);
      const data = err?.data || err?.originalError || {};
      const fieldErrors = data.errors || {};
      const emailMsg =
        fieldErrors.email ||
        (typeof data.message === "string" &&
        data.message.toLowerCase().includes("email")
          ? data.message
          : "");
      const uniMsg =
        fieldErrors.uniID ||
        (typeof data.message === "string" &&
        data.message.toLowerCase().includes("uni")
          ? data.message
          : "");
      if (emailMsg) setEmailFieldError(emailMsg);
      if (uniMsg) setUniIDFieldError(uniMsg);
    }
  };

  const handleEmailBlur = () => {
    if (!email.trim()) {
      setEmailFieldError("Email address is required.");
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

  useEffect(() => {
    if ((isSuccess || validationError) && !showOtpPopup) {
      const timer = setTimeout(() => {
        reset();
        setValidationError("");
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [isSuccess, validationError, showOtpPopup, reset]);

  return (
    <AuthShell activeTab="signup">
      <div className="mt-6">
        <h2 className="mb-1 text-2xl font-bold text-[#0F172A]">
          Create Account
        </h2>
        <p className="mb-5 text-sm text-[#64748B]">Sign up to join CPCCU</p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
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
            setData={setEmail}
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
              title="City University ID"
              id="userUniID"
              placeholder="City University ID"
              icon={IdCard}
              maxLength={20}
              compact
              className="text-[13px] sm:text-sm"
              data={uniID}
              setData={setUniID}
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
          <InputBox
            type="text"
            inputMode="numeric"
            title="Batch No."
            id="userBatch"
            placeholder="Batch No."
            icon={Hash}
            maxLength={10}
            compact
            className="text-[13px] sm:text-sm"
            data={batch}
            setData={setBatch}
          />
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

      {validationError && (
        <ErrorAlert title="Validation Error" text={validationError} />
      )}
      {isError && (
        <ErrorAlert
          title="Registration failed!"
          text={error?.data?.message || "Please check your details."}
        />
      )}
      {showOtpPopup && (
        <OtpVerifyPopup
          email={email}
          onVerified={() => {
            setShowOtpPopup(false);
            router.push("/login");
          }}
          onClosed={() => setShowOtpPopup(false)}
        />
      )}
    </AuthShell>
  );
}
