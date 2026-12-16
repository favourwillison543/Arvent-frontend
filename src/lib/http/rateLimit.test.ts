import { afterEach, describe, expect, it, vi } from "vitest";

import { limitVisitor } from "./rateLimit";

const from = (ip?: string) => new Request("https://arvent.example/api/pixabay", { headers: ip ? { "x-forwarded-for": ip } : {} });

afterEach(() => vi.unstubAllEnvs());

describe("limitVisitor", () => {
  it("stops one visitor without stopping another, and starts again after a minute", () => {
    vi.stubEnv("VISITOR_IP_HEADER", "x-forwarded-for");
    const ask = (ip: string, now: number) => limitVisitor(from(ip), "a", 2, now);

    expect([ask("1.1.1.1", 0), ask("1.1.1.1", 1)]).toEqual([null, null]);
    const stopped = ask("1.1.1.1", 2);
    expect(stopped?.status).toBe(429);
    expect(stopped?.headers.get("retry-after")).toBe("60");
    expect(ask("2.2.2.2", 2)).toBeNull();
    expect(ask("1.1.1.1", 60_001)).toBeNull();
  });

  it("does not believe an address nobody vouched for", () => {
    vi.stubEnv("VISITOR_IP_HEADER", "");
    const answers = Array.from({ length: 21 }, (_, i) => limitVisitor(from(`9.9.9.${i}`), "b", 2, 0));
    expect(answers.filter(Boolean)).toHaveLength(1);
  });
});
