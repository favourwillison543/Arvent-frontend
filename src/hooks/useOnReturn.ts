import { useEffect, useRef } from "react";

/**
 * Runs when the browser's Back button brings this page back exactly as it was
 * left. A pay button disabled with "Opening secure checkout…" would otherwise
 * stay disabled for someone who comes back from Paystack.
 */
export function useOnReturn(onReturn: () => void) {
  const latest = useRef(onReturn);
  useEffect(() => {
    latest.current = onReturn;
  });
  useEffect(() => {
    const restored = (event: PageTransitionEvent) => {
      if (event.persisted) latest.current();
    };
    window.addEventListener("pageshow", restored);
    return () => window.removeEventListener("pageshow", restored);
  }, []);
}
