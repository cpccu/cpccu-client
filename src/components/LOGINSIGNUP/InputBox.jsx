"use client";

import cn from "@/lib/cn";
import { stripControlChars } from "@/lib/input-validation";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Eye, EyeOff } from "lucide-react";

export default function InputBox({
  type,
  title,
  id,
  placeholder,
  data,
  setData,
  clName,
  autoComplete,
  invalid = false,
  inputMode,
  onBlur,
  className: extraClassName,
  maxLength,
  pattern,
  icon: Icon,
  required = true,
  compact = false,
}) {
  const isPassword = type === "password";
  const [showPassword, setShowPassword] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  return (
    <div className={cn("flex flex-col gap-1.5", clName)}>
      <label htmlFor={id} className="sr-only">
        {title}
      </label>
      <motion.div
        animate={
          invalid
            ? { x: [0, -5, 5, -3, 3, 0] }
            : isFocused
              ? { y: -1 }
              : { y: 0 }
        }
        transition={
          invalid
            ? { duration: 0.32, ease: "easeInOut" }
            : { type: "spring", stiffness: 420, damping: 28 }
        }
        className="relative"
      >
        {Icon && (
          <motion.span
            aria-hidden="true"
            animate={{
              scale: isFocused ? 1.12 : 1,
              color: invalid
                ? "#ef4444"
                : isFocused
                  ? "#0B63F6"
                  : "#64748B",
            }}
            transition={{ type: "spring", stiffness: 450, damping: 24 }}
            className={cn(
              "pointer-events-none absolute top-1/2 z-10 -translate-y-1/2",
              compact ? "left-3" : "left-3.5",
            )}
          >
            <Icon className="h-[18px] w-[18px]" strokeWidth={1.9} />
          </motion.span>
        )}

        <input
          onChange={(e) => {
            const nextValue = isPassword
              ? e.target.value
              : stripControlChars(e.target.value);
            setData(nextValue);
          }}
          onFocus={() => setIsFocused(true)}
          onBlur={(e) => {
            setIsFocused(false);
            onBlur?.(e);
          }}
          className={cn(
            "h-11 w-full rounded-xl border bg-white text-sm text-[#0F172A] shadow-xs outline-none transition-all duration-200 placeholder:text-[#64748B] autofill:shadow-[inset_0_0_0_1000px_#ffffff] focus:ring-4 sm:h-12",
            Icon ? (compact ? "pl-9" : "pl-11") : "pl-4",
            isPassword ? "pr-11" : compact ? "pr-3" : "pr-4",
            invalid
              ? "border-red-400 focus:border-red-500 focus:ring-red-500/15"
              : isFocused
                ? "border-[#0B63F6] shadow-[0_8px_22px_-10px_rgba(11,99,246,0.35)] ring-4 ring-[#0B63F6]/15"
                : "border-[#E2E8F0] hover:border-slate-300 hover:bg-slate-50/40 focus:border-[#0B63F6] focus:ring-[#0B63F6]/15",
            extraClassName,
          )}
          type={isPassword && showPassword ? "text" : type}
          id={id}
          placeholder={placeholder || title}
          value={data}
          autoComplete={autoComplete}
          inputMode={inputMode}
          aria-invalid={invalid || undefined}
          required={required}
          maxLength={maxLength}
          pattern={pattern}
        />

        {/* Animated bottom accent bar on focus */}
        <motion.span
          aria-hidden="true"
          initial={false}
          animate={{
            scaleX: isFocused ? 1 : 0,
            opacity: isFocused ? 1 : 0,
          }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className={cn(
            "pointer-events-none absolute bottom-0 left-3 right-3 h-[2px] origin-center rounded-full",
            invalid ? "bg-red-500" : "bg-[#0B63F6]",
          )}
        />

        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((current) => !current)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            className="absolute right-1.5 top-1/2 z-10 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#64748B] transition hover:bg-slate-100 hover:text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B63F6] active:scale-90"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={showPassword ? "visible" : "hidden"}
                initial={{ opacity: 0, scale: 0.75 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.75 }}
                transition={{ duration: 0.14 }}
                className="inline-flex items-center justify-center"
              >
                {showPassword ? (
                  <Eye
                    aria-hidden="true"
                    className="h-[18px] w-[18px]"
                    strokeWidth={1.8}
                  />
                ) : (
                  <EyeOff
                    aria-hidden="true"
                    className="h-[18px] w-[18px]"
                    strokeWidth={1.8}
                  />
                )}
              </motion.span>
            </AnimatePresence>
          </button>
        )}
      </motion.div>
    </div>
  );
}
