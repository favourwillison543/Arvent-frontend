"use client";

import { useEffect } from "react";

/**
 * Shown when the root layout itself fails, so there is no layout, font or
 * stylesheet to lean on: it brings its own. Anything below the layout is
 * `error.tsx`'s job.
 */
export default function GlobalError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          padding: 24,
          boxSizing: "border-box",
          background: "#f7f4eb",
          color: "#18181b",
          fontFamily: "system-ui, sans-serif",
          textAlign: "center",
        }}
      >
        <title>Something went wrong | Arvent</title>
        <main style={{ maxWidth: 420 }}>
          <h1 style={{ fontSize: 26, margin: "0 0 12px" }}>Arvent didn’t load.</h1>
          <p style={{ margin: "0 0 24px", lineHeight: 1.6, color: "#6b6b66" }}>
            Something went wrong on our side. Please try again.
          </p>
          <button
            type="button"
            onClick={() => retry()}
            style={{
              minHeight: 48,
              padding: "0 28px",
              border: 0,
              borderRadius: 999,
              background: "#18181b",
              color: "#f7f4eb",
              font: "inherit",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Try again
          </button>
          {error.digest && <p style={{ marginTop: 24, fontSize: 12, color: "#6b6b66" }}>Reference: {error.digest}</p>}
        </main>
      </body>
    </html>
  );
}
