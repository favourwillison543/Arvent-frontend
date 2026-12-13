import { afterEach, describe, expect, it, vi } from "vitest";

import { signVisitor, VISITOR_HEADER, withVisitor } from "@/lib/http/visitor";

const SECRET = "a".repeat(40);

function configure(secret = SECRET, header = "x-forwarded-for") {
  vi.stubEnv("FRONTEND_PROXY_SECRET", secret);
  vi.stubEnv("VISITOR_IP_HEADER", header);
}

const sent = (headers: Record<string, string>) =>
  withVisitor(new Headers(headers)).get(VISITOR_HEADER);

afterEach(() => vi.unstubAllEnvs());

describe("visitor address", () => {
  /** The API checks this with its own copy; both repositories test this line. */
  it("is signed in the format the API verifies", () => {
    expect(signVisitor("197.211.61.57", SECRET, 1_800_000_000_000)).toBe(
      "v1,1800000000,197.211.61.57,WjenRlatHJNoRFVLatFyYmy9zzQcwf7-GjI7tu0-zeo",
    );
  });

  it("comes from the platform's header, whatever else the visitor claims", () => {
    configure();

    expect(
      sent({
        "x-forwarded-for": "197.211.61.57",
        "x-vercel-forwarded-for": "6.6.6.6",
        "x-real-ip": "6.6.6.6",
        [VISITOR_HEADER]: "v1,1,6.6.6.6,forged",
      }),
    ).toMatch(/^v1,\d+,197\.211\.61\.57,/);
  });

  it("is left out, and a forged one removed, when it cannot be vouched for", () => {
    const forged = { [VISITOR_HEADER]: "v1,1,6.6.6.6,forged" };

    configure();
    expect(sent(forged)).toBeNull();
    expect(sent({ ...forged, "x-forwarded-for": "1.1.1.1, 2.2.2.2" })).toBeNull();
    configure("");
    expect(sent({ ...forged, "x-forwarded-for": "1.1.1.1" })).toBeNull();
    configure(SECRET, "");
    expect(sent({ ...forged, "x-forwarded-for": "1.1.1.1" })).toBeNull();
  });
});
