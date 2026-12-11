/**
 * Jolly's welcome shows once after each sign-in: we remember which account already saw it on this device
 * and forget it on sign-out. Holds only the user's own id, never anything private.
 */
const KEY = "jg-welcome-seen";

export function shouldWelcome(userId: string): boolean {
  try {
    return localStorage.getItem(KEY) !== userId;
  } catch {
    return false; // storage blocked: never trap the user in a loop
  }
}

export function markWelcomed(userId: string) {
  try {
    localStorage.setItem(KEY, userId);
  } catch {
    /* storage blocked */
  }
}

export function resetWelcome() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* storage blocked */
  }
}
