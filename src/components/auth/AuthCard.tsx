import type { ReactNode } from "react";

/** The card every auth screen sits in, with the same heading style. */
export default function AuthCard({
  title,
  accent,
  description,
  children,
}: {
  title: string;
  /** The italic end of the heading, e.g. "password?". */
  accent: string;
  description: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="w-full max-w-md rounded-sheet bg-surface p-6 sm:px-8 sm:py-7">
      <h1 className="font-display text-[clamp(1.6rem,2.6vw,2rem)] font-bold leading-[1.05] tracking-[-0.035em]">
        {title}{" "}
        <span className="font-accent text-[1.1em] font-normal italic tracking-normal">
          {accent}
        </span>
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">{description}</p>
      <div className="mt-5">{children}</div>
    </section>
  );
}
