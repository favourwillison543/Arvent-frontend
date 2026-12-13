import { describe, expect, it } from "vitest";
import { deadlineText } from "./deadline";

const now = new Date("2026-12-13T10:00:00Z");
const at = (minutes: number) => new Date(now.getTime() + minutes * 60_000).toISOString();

describe("deadlineText", () => {
  it("counts down, and never hides a missing or passed deadline", () => {
    expect(deadlineText(at(16 * 60), now)).toBe("16 h left");
    expect(deadlineText(at(45), now)).toBe("45 min left");
    expect(deadlineText(at(72 * 60), now)).toBe("3 days left");
    expect(deadlineText(at(-1), now)).toBe("Deadline passed");
    expect(deadlineText(null, now)).toBe("No deadline given: check now");
  });
});
