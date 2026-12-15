// Loading the plans inside the store app takes several native calls. Each one is named and timed, so a
// failure says which step broke and why instead of leaving an empty page.

/** Which step of loading the store plans failed, and what the store answered. */
export class StoreStepError extends Error {
  constructor(readonly step: string, readonly reason: unknown) {
    super(`store step failed: ${step}`);
  }
}

/**
 * Runs one step with a time limit. A native call that cannot be delivered (plugin missing, store
 * unreachable) is never rejected by Capacitor: without the limit the page would load forever.
 */
export function storeStep<T>(step: string, ms: number, work: Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new StoreStepError(step, { code: "timeout" })), ms);
    work.then(
      (value) => { clearTimeout(timer); resolve(value); },
      (reason: unknown) => { clearTimeout(timer); reject(new StoreStepError(step, reason)); },
    );
  });
}

/** "offerings · 23 · None of the products…": short and free of secrets, enough for support to tell the cause. */
export function supportDetail(error: unknown): string {
  const step = error instanceof StoreStepError ? error.step : "load";
  const reason = (error instanceof StoreStepError ? error.reason : error) as { code?: unknown; errorCode?: unknown; message?: unknown } | null | undefined;
  const code = reason?.code ?? reason?.errorCode;
  const message = typeof reason?.message === "string" ? reason.message.replace(/\s+/g, " ").trim().slice(0, 160) : "";
  return [step, code === undefined || code === null ? "" : String(code), message].filter((part) => part.length > 0).join(" · ");
}
