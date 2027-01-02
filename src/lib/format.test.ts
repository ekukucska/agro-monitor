import { describe, expect, it } from "vitest";
import { formatDate, formatDateTime, formatMm } from "@/lib/format";

describe("format", () => {
  it("writes dates as day, short month and year", () => {
    expect(formatDate("2027-01-02")).toBe("2 Jan 2027");
    expect(formatDate("2026-09-30")).toBe("30 Sep 2026");
  });

  it("writes moments in Romanian time", () => {
    expect(formatDateTime(new Date("2027-01-02T12:05:00Z"))).toBe("2 Jan 2027, 14:05");
    expect(formatDateTime(new Date("2026-06-30T21:30:00Z"))).toBe("1 Jul 2026, 00:30");
  });

  it("writes mm with one decimal", () => {
    expect(formatMm(40)).toBe("40.0 mm");
    expect(formatMm(5.72)).toBe("5.7 mm");
  });
});
