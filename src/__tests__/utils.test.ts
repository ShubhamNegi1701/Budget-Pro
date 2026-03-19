import { describe, it, expect } from "vitest";
import { lastDayOfMonth } from "@/lib/utils";

describe("lastDayOfMonth", () => {
  it("returns correct last day for 31-day months", () => {
    expect(lastDayOfMonth("2026-01")).toBe("2026-01-31");
    expect(lastDayOfMonth("2026-03")).toBe("2026-03-31");
    expect(lastDayOfMonth("2026-05")).toBe("2026-05-31");
    expect(lastDayOfMonth("2026-07")).toBe("2026-07-31");
    expect(lastDayOfMonth("2026-08")).toBe("2026-08-31");
    expect(lastDayOfMonth("2026-10")).toBe("2026-10-31");
    expect(lastDayOfMonth("2026-12")).toBe("2026-12-31");
  });

  it("returns correct last day for 30-day months", () => {
    expect(lastDayOfMonth("2026-04")).toBe("2026-04-30");
    expect(lastDayOfMonth("2026-06")).toBe("2026-06-30");
    expect(lastDayOfMonth("2026-09")).toBe("2026-09-30");
    expect(lastDayOfMonth("2026-11")).toBe("2026-11-30");
  });

  it("handles February in non-leap year", () => {
    expect(lastDayOfMonth("2025-02")).toBe("2025-02-28");
    expect(lastDayOfMonth("2026-02")).toBe("2026-02-28");
  });

  it("handles February in leap year", () => {
    expect(lastDayOfMonth("2024-02")).toBe("2024-02-29");
    expect(lastDayOfMonth("2028-02")).toBe("2028-02-29");
  });

  it("pads single-digit months and days correctly", () => {
    expect(lastDayOfMonth("2026-01")).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(lastDayOfMonth("2026-02")).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
