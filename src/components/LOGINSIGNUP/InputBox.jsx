"use client";

import cn from "@/lib/cn";
import { useState } from "react";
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

  return (
    <div className={cn("flex flex-col gap-1.5", clName)}>
      <label htmlFor={id} className="sr-only">
        {title}
      </label>
      <div className="relative">
        {Icon && (
          <Icon
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#64748B]",
              compact ? "left-3" : "left-3.5",
            )}
            strokeWidth={1.8}
          />
        )}
        <input
          onChange={(e) => setData(e.target.value)}
          onBlur={onBlur}
          className={cn(
            "h-11 w-full rounded-xl border bg-white text-sm text-[#0F172A] shadow-xs outline-none transition placeholder:text-[#64748B] autofill:shadow-[inset_0_0_0_1000px_#ffffff] focus:ring-4 sm:h-12",
            Icon ? (compact ? "pl-9" : "pl-11") : "pl-4",
            isPassword ? "pr-11" : compact ? "pr-3" : "pr-4",
            invalid
              ? "border-red-400 focus:border-red-500 focus:ring-red-500/15"
              : "border-[#E2E8F0] hover:border-slate-300 focus:border-[#0B63F6] focus:ring-[#0B63F6]/15",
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
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((current) => !current)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            className="absolute right-1.5 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#64748B] transition hover:bg-slate-100 hover:text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B63F6]"
          >
            {showPassword ? (
              <Eye aria-hidden="true" className="h-[18px] w-[18px]" strokeWidth={1.8} />
            ) : (
              <EyeOff
                aria-hidden="true"
                className="h-[18px] w-[18px]"
                strokeWidth={1.8}
              />
            )}
          </button>
        )}
      </div>
    </div>
  );
}
