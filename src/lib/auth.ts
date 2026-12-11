import { z } from "zod";

/** Messages are i18n keys in the "auth" section of the app namespace. */
export const emailSchema = z.string().trim().min(1, "errors.emailRequired").email("errors.emailInvalid");
export const passwordSchema = z.string().min(8, "errors.passwordShort").max(72, "errors.passwordLong");

export const loginSchema = z.object({ email: emailSchema, password: z.string().min(1, "errors.passwordRequired") });

export const signupSchema = z
  .object({
    displayName: z.string().trim().min(1, "errors.nameRequired").max(80, "errors.nameLong"),
    email: emailSchema,
    password: passwordSchema,
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "errors.passwordMismatch" });

export const resetRequestSchema = z.object({ email: emailSchema });

export const newPasswordSchema = z
  .object({ password: passwordSchema, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "errors.passwordMismatch" });

export const displayNameSchema = z.string().trim().min(1, "errors.nameRequired").max(80, "errors.nameLong");

/** Guest (anonymous) sessions do not count as signed in for the private app area. */
export function isFullAccount(user: { is_anonymous?: boolean } | null | undefined): boolean {
  return Boolean(user) && user?.is_anonymous !== true;
}

/** Google sign-in needs the Google provider configured in Supabase Auth; set VITE_GOOGLE_SIGN_IN_ENABLED=true only then — no fake buttons. */
export const GOOGLE_SIGN_IN_ENABLED = import.meta.env["VITE_GOOGLE_SIGN_IN_ENABLED"] === "true";
