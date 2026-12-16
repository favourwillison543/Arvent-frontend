/**
 * Can this tab reach Arvent right now?
 *
 * `navigator.onLine` only knows about the network card, so it is one of two
 * signals. The other is our own requests: when one gets no answer, the API's
 * health address is asked before anybody is told, so a single dropped request
 * never flashes a warning. While there is no answer it is asked again, less and
 * less often, up to once every 30 seconds.
 *
 * This only describes the connection. It never says anything about the session.
 */
export type Connection = "online" | "offline" | "unreachable" | "restored";

const HEALTH_URL = "/backend/health";
const HEALTH_TIMEOUT_MS = 8000;
const RECHECK_MS = [3000, 5000, 10_000, 20_000, 30_000];
const RESTORED_MS = 3000;

let state: Connection = "online";
let checking = false;
let failures = 0;
let recheck: ReturnType<typeof setTimeout> | undefined;
let settle: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

const isDown = () => state === "offline" || state === "unreachable";

function set(next: Connection) {
  if (next === state) return;

  state = next;
  clearTimeout(settle);
  if (next === "restored") settle = setTimeout(() => set("online"), RESTORED_MS);
  listeners.forEach((listener) => listener());
}

/** The API answered, whatever it said. */
export function reportReachable() {
  clearTimeout(recheck);
  failures = 0;
  if (isDown()) set("restored");
}

/** A request got no answer from the API: find out whether that was a blip. */
export async function checkConnection() {
  if (typeof window === "undefined" || checking) return;
  if (!navigator.onLine) return set("offline");

  checking = true;
  clearTimeout(recheck);

  try {
    const response = await fetch(HEALTH_URL, {
      cache: "no-store",
      signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS),
    });
    if (response.status >= 500) throw new Error("No answer from the API");
    reportReachable();
  } catch {
    set(navigator.onLine ? "unreachable" : "offline");
    recheck = setTimeout(
      () => void checkConnection(),
      RECHECK_MS[Math.min(failures++, RECHECK_MS.length - 1)],
    );
  } finally {
    checking = false;
  }
}

/**
 * No response, a gateway error, or a 500 without the API's own problem document
 * (what the `/backend` rewrite answers when the API is not there).
 */
export function isUnanswered(
  response: { status: number; data?: unknown } | undefined,
): boolean {
  if (!response) return true;
  if (response.status >= 502 && response.status <= 504) return true;

  return response.status === 500 && (typeof response.data !== "object" || !response.data);
}

export const getConnection = () => state;

export function subscribeToConnection(listener: () => void) {
  if (!listeners.size) {
    window.addEventListener("offline", checkConnection);
    window.addEventListener("online", checkConnection);
    if (!navigator.onLine) void checkConnection();
  }
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
    if (listeners.size) return;
    window.removeEventListener("offline", checkConnection);
    window.removeEventListener("online", checkConnection);
  };
}
