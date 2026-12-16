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
  if (!password) return null;

  const validation = validatePassword(password);
  const score = Math.max(validation.strength, 1);
  const label = strengthLabels[score - 1];
  const color = strengthColors[score - 1];

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-[#E2E8F0] bg-slate-50/80 p-3 text-xs">
      <div>
        <div className="h-1.5 overflow-hidden rounded-full bg-slate-200">
          <div
            className={`h-full rounded-full transition-all ${color}`}
            style={{ width: `${score * 20}%` }}
          />
        </div>
        <p className="mt-1.5 font-semibold text-[#0F172A]">
          Strength: {label}
        </p>
      </div>
      <ul className="grid gap-1 text-xs text-[#475569] sm:grid-cols-2">
        {validation.checks.map((check) => (
          <li
            className={
              check.isValid ? "font-medium text-emerald-700" : "text-[#64748B]"
            }
            key={check.id}
          >
            {check.isValid ? "✓" : "•"} {check.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
