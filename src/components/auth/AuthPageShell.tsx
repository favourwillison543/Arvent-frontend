import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";

/** The full-screen frame of the auth pages: wordmark, a way home, the card centred. */
export default function AuthPageShell({ children }: { children: ReactNode }) {
  return (
    // overflow-clip (not overflow-hidden) so the washes are still clipped
    // but <main> doesn't become a scroll container, which would break sticky.
    <main className="organizer-workspace relative h-dvh overflow-clip bg-background text-foreground">
      {/* soft color washes, same family as the landing page */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-32 -top-28 size-96 rounded-full bg-[#f3a6ff]/30 blur-[90px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-36 left-[8%] h-80 w-96 rounded-full bg-[#ffd27a]/35 blur-[95px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 top-1/4 size-96 rounded-full bg-[#ff7ab8]/25 blur-[100px]"
      />

      <div className="relative mx-auto h-full min-h-0 w-full max-w-page">
        <div className="flex h-full min-h-0 flex-col overflow-y-auto px-5 py-4 [scrollbar-width:none] sm:px-8 lg:px-14 lg:py-6 [&::-webkit-scrollbar]:hidden">
          <header className="flex shrink-0 items-center justify-between gap-4">
            <Link
              href="/"
              aria-label="Arvent home"
              className="flex w-fit items-center"
            >
              <Image
                src="/brand/arvent-wordmark.svg"
                alt="Arvent"
                width={176}
                height={28}
                unoptimized
                priority
                className="h-7 w-auto dark:hidden"
              />
              <Image
                src="/brand/arvent-wordmark-white.svg"
                alt=""
                aria-hidden="true"
                width={176}
                height={28}
                unoptimized
                priority
                className="hidden h-7 w-auto dark:block"
              />
            </Link>
            <Link
              href="/"
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
            >
              Back to home
            </Link>
          </header>

          <div className="flex flex-1 items-center justify-center py-2">
            {children}
          </div>
        </div>
      </div>
    </main>
  );
}
