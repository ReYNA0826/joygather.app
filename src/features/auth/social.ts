// Sign in with Apple / Google. In a browser it is Supabase's redirect flow. Inside the store app
// (Capacitor shell) Google refuses web views, so both go through the phone's own account sheet
// (plugin "SocialLogin" in native/) and the resulting ID token is handed to Supabase.
import { supabase } from "@/integrations/supabase/client";
import { callNative, nativePlatform, type NativePlatform } from "@/lib/native";

export type SocialProvider = "apple" | "google";

/** Public values only. A provider shows up only once it is configured in Supabase Auth: no fake buttons. */
export type SocialConfig = { google: boolean; apple: boolean; googleWebClientId: string; googleIosClientId: string };

export function socialConfigFromEnv(env: Record<string, string | undefined>): SocialConfig {
  return {
    google: env["VITE_GOOGLE_SIGN_IN_ENABLED"] === "true",
    apple: env["VITE_APPLE_SIGN_IN_ENABLED"] === "true",
    googleWebClientId: env["VITE_GOOGLE_WEB_CLIENT_ID"] ?? "",
    googleIosClientId: env["VITE_GOOGLE_IOS_CLIENT_ID"] ?? "",
  };
}

/** Which buttons to show, Apple first. */
export function socialProviders(config: SocialConfig, platform: NativePlatform | null): SocialProvider[] {
  if (platform === null) return [...(config.apple ? (["apple"] as const) : []), ...(config.google ? (["google"] as const) : [])];
  // Android: Google only (Apple has no native sheet there).
  if (platform === "android") return config.google && config.googleWebClientId ? ["google"] : [];
  // iOS: Apple requires its own sign-in wherever another provider is offered, so Google never appears alone.
  if (!config.apple) return [];
  return config.google && config.googleWebClientId && config.googleIosClientId ? ["apple", "google"] : ["apple"];
}

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

type NativeLogin = { result?: { idToken?: string | null } };

/** True when the session started (native) or the browser is leaving for the provider (web). */
export async function socialSignIn(provider: SocialProvider, config: SocialConfig, redirectTo: string): Promise<boolean> {
  const platform = nativePlatform();
  if (platform === null) {
    const res = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo } });
    return !res.error;
  }
  try {
    // The provider signs the hashed nonce into the token; Supabase checks it against the raw one.
    const rawNonce = crypto.randomUUID() + crypto.randomUUID();
    const nonce = await sha256Hex(rawNonce);
    await callNative("SocialLogin", "initialize", provider === "google"
      ? { google: { webClientId: config.googleWebClientId, iOSClientId: config.googleIosClientId, iOSServerClientId: config.googleWebClientId, mode: "online" } }
      : { apple: { redirectUrl: "" } });
    const login = await callNative<NativeLogin>("SocialLogin", "login", {
      provider,
      options: { scopes: provider === "google" ? ["email", "profile"] : ["email", "name"], nonce },
    });
    const token = login.result?.idToken;
    if (!token) return false;
    const res = await supabase.auth.signInWithIdToken({ provider, token, nonce: rawNonce });
    return !res.error;
  } catch {
    return false; // includes the user closing the sheet
  }
}
