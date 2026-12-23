import { z } from "zod";

export const PASSWORD_MAX_LENGTH = 128;

export const CONTACT_LIMITS = {
  nameMin: 2,
  nameMax: 100,
  emailMax: 254,
  subjectMin: 2,
  subjectMax: 150,
  messageMin: 10,
  messageMax: 2000,
};

// Rejects whitespace, quotes, angle brackets, and scripts in local/domain parts
// while accepting standard RFC 5322 email characters.
export const SAFE_EMAIL_RE =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/;

export function stripControlChars(value, { allowNewlines = false } = {}) {
  const str = String(value ?? "");
  if (allowNewlines) {
    return str
      .replace(/\r\n?/g, "\n")
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g, "");
  }
  return str.replace(/[\u0000-\u001F\u007F-\u009F]/g, "");
}

export function hasAngleBrackets(value) {
  return /[<>]/.test(String(value ?? ""));
}

export function isValidEmail(value) {
  const normalized = stripControlChars(value).trim();
  return (
    normalized.length > 0 &&
    normalized.length <= CONTACT_LIMITS.emailMax &&
    SAFE_EMAIL_RE.test(normalized)
  );
}

export function isSafeAuthIdentifier(value) {
  const normalized = stripControlChars(value).trim();
  if (!normalized || normalized.length > CONTACT_LIMITS.emailMax) {
    return false;
  }
  if (hasAngleBrackets(normalized)) {
    return false;
  }
  if (normalized.includes("@")) {
    return SAFE_EMAIL_RE.test(normalized);
  }
  return /^[a-zA-Z0-9._-]+$/.test(normalized);
}

export const contactFormSchema = z.object({
  name: z
    .string()
    .transform((v) => stripControlChars(v).trim())
    .refine((v) => v.length >= CONTACT_LIMITS.nameMin, {
      message: `Name must be at least ${CONTACT_LIMITS.nameMin} characters.`,
    })
    .refine((v) => v.length <= CONTACT_LIMITS.nameMax, {
      message: `Name must be at most ${CONTACT_LIMITS.nameMax} characters.`,
    })
    .refine((v) => !hasAngleBrackets(v), {
      message: "Name cannot contain < or > characters.",
    }),
  email: z
    .string()
    .transform((v) => stripControlChars(v).trim().toLowerCase())
    .refine((v) => isValidEmail(v), {
      message: "Please enter a valid email address.",
    }),
  subject: z
    .string()
    .transform((v) => stripControlChars(v).trim())
    .refine((v) => v.length >= CONTACT_LIMITS.subjectMin, {
      message: `Subject must be at least ${CONTACT_LIMITS.subjectMin} characters.`,
    })
    .refine((v) => v.length <= CONTACT_LIMITS.subjectMax, {
      message: `Subject must be at most ${CONTACT_LIMITS.subjectMax} characters.`,
    })
    .refine((v) => !hasAngleBrackets(v), {
      message: "Subject cannot contain < or > characters.",
    }),
  message: z
    .string()
    .transform((v) => stripControlChars(v, { allowNewlines: true }).trim())
    .refine((v) => v.length >= CONTACT_LIMITS.messageMin, {
      message: `Message must be at least ${CONTACT_LIMITS.messageMin} characters.`,
    })
    .refine((v) => v.length <= CONTACT_LIMITS.messageMax, {
      message: `Message must be at most ${CONTACT_LIMITS.messageMax} characters.`,
    }),
});

export function validateContactForm(values) {
  const parsed = contactFormSchema.safeParse({
    name: values?.name ?? "",
    email: values?.email ?? "",
    subject: values?.subject ?? "",
    message: values?.message ?? "",
  });

  if (parsed.success) {
    return { success: true, data: parsed.data, errors: {} };
  }

  const errors = {};
  for (const issue of parsed.error?.issues || []) {
    const field = issue.path?.[0];
    if (field && !errors[field]) {
      errors[field] = issue.message;
    }
  }

  return { success: false, data: null, errors };
}
