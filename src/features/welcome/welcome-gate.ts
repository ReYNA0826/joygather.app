/**
 * The JoyGather helper's guided tour opens by itself when the user signs in or opens the app, once per app session,
 * until that account has watched it to the end (or asked not to see it again) on this device.
 * Stores only the user's own id, never anything private.
 */
const DONE_KEY = "jg-tour-done"; // localStorage: ids of accounts that finished the tour on this device
const SESSION_KEY = "jg-tour-shown"; // sessionStorage: id of the account already greeted in this app session

function doneIds(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(DONE_KEY) ?? "[]");
    return Array.isArray(raw)
      ? raw.filter((v): v is string => typeof v === "string").slice(-20)
      : [];
  } catch {
    return [];
  }
}

export function shouldWelcome(userId: string): boolean {
  try {
    if (doneIds().includes(userId)) return false;
    return sessionStorage.getItem(SESSION_KEY) !== userId;
  } catch {
    return false; // storage blocked: never trap the user in a loop
  }
}

/** Called when the tour page opens, so it is not forced again during this app session. */
export function markWelcomed(userId: string) {
  try {
    sessionStorage.setItem(SESSION_KEY, userId);
  } catch {
    /* storage blocked */
  }
}

/** The user watched the whole tour or asked not to see it again: stop opening it by itself for this account. */
export function markTourDone(userId: string) {
  try {
    const ids = doneIds().filter((id) => id !== userId);
    localStorage.setItem(DONE_KEY, JSON.stringify([...ids, userId]));
  } catch {
    /* storage blocked */
  }
}

/** On sign-out: the next sign-in greets again (unless the tour was already finished). */
export function resetWelcome() {
  try {
    sessionStorage.removeItem(SESSION_KEY);
    localStorage.removeItem("jg-welcome-seen"); // old key from the first version
  } catch {
    /* storage blocked */
  }
}
