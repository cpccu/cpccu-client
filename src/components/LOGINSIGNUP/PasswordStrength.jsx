"use client";

import { AnimatePresence, motion } from "framer-motion";
import { validatePassword } from "@/lib/password-validation";

const strengthLabels = ["Very weak", "Weak", "Fair", "Good", "Strong"];
const strengthColors = [
  "bg-red-500",
  "bg-orange-500",
  "bg-yellow-500",
  "bg-lime-500",
  "bg-green-600",
];

export default function PasswordStrength({ password }) {
  const validation = validatePassword(password || "");
  const score = Math.max(validation.strength, 1);
  const label = strengthLabels[score - 1];
  const color = strengthColors[score - 1];

  return (
    <AnimatePresence>
      {password ? (
        <motion.div
          initial={{ opacity: 0, y: -6, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -6, scale: 0.98 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col gap-2 rounded-xl border border-[#E2E8F0] bg-slate-50/85 p-3 text-xs"
        >
          <div>
            <div className="h-1.5 overflow-hidden rounded-full bg-slate-200">
              <motion.div
                className={`h-full rounded-full transition-colors duration-300 ${color}`}
                initial={{ width: 0 }}
                animate={{ width: `${score * 20}%` }}
                transition={{ type: "spring", stiffness: 260, damping: 24 }}
              />
            </div>
            <p className="mt-1.5 font-semibold text-[#0F172A]">
              Strength: {label}
            </p>
          </div>
          <ul className="grid gap-1 text-xs text-[#475569] sm:grid-cols-2">
            {validation.checks.map((check) => (
              <li
                className={`flex items-center gap-1 transition-colors duration-200 ${
                  check.isValid ? "font-medium text-emerald-700" : "text-[#64748B]"
                }`}
                key={check.id}
              >
                <motion.span
                  key={check.isValid ? "ok" : "pending"}
                  initial={{ scale: 0.7 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 500, damping: 20 }}
                >
                  {check.isValid ? "✓" : "•"}
                </motion.span>
                <span>{check.label}</span>
              </li>
            ))}
          </ul>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
