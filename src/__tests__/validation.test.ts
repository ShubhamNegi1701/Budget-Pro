import { describe, it, expect } from "vitest";

describe("Statement upload validation", () => {
  it("rejects month out of range", () => {
    const validateMonth = (m: number) => {
      if (m < 1 || m > 12) throw new Error("Month must be between 1 and 12");
    };
    expect(() => validateMonth(0)).toThrow();
    expect(() => validateMonth(13)).toThrow();
    expect(() => validateMonth(-1)).toThrow();
    expect(() => validateMonth(1)).not.toThrow();
    expect(() => validateMonth(12)).not.toThrow();
  });

  it("rejects invalid year", () => {
    const validateYear = (y: number) => {
      if (y < 2000 || y > 2100) throw new Error("Invalid year");
    };
    expect(() => validateYear(1999)).toThrow();
    expect(() => validateYear(2101)).toThrow();
    expect(() => validateYear(2026)).not.toThrow();
  });

  it("rejects oversized files", () => {
    const MAX_FILE_SIZE = 20 * 1024 * 1024;
    const validateSize = (size: number) => {
      if (size > MAX_FILE_SIZE) throw new Error("File size exceeds 20MB limit");
    };
    expect(() => validateSize(MAX_FILE_SIZE + 1)).toThrow();
    expect(() => validateSize(MAX_FILE_SIZE)).not.toThrow();
    expect(() => validateSize(1000)).not.toThrow();
  });
});

describe("AI response validation", () => {
  function validateParsedTransactions(raw: unknown): { date: string; description: string; amount: number; type: string; suggested_category: string }[] {
    if (!Array.isArray(raw)) throw new Error("Expected array");

    const parsed = raw
      .filter(
        (item: Record<string, unknown>) =>
          typeof item.date === "string" &&
          typeof item.description === "string" &&
          typeof item.amount === "number" &&
          item.amount > 0 &&
          (item.type === "income" || item.type === "expense")
      )
      .map((item: Record<string, unknown>) => ({
        date: String(item.date),
        description: String(item.description),
        amount: Number(item.amount),
        type: String(item.type),
        suggested_category: typeof item.suggested_category === "string" ? item.suggested_category : "Other",
      }));

    if (parsed.length === 0) throw new Error("No valid transactions found");
    return parsed;
  }

  it("parses valid transaction array", () => {
    const raw = [
      { date: "2026-01-15", description: "COSTCO", amount: 52.34, type: "expense", suggested_category: "Groceries" },
    ];
    const result = validateParsedTransactions(raw);
    expect(result).toHaveLength(1);
    expect(result[0].description).toBe("COSTCO");
  });

  it("filters out malformed entries", () => {
    const raw = [
      { date: "2026-01-15", description: "COSTCO", amount: 52.34, type: "expense" },
      { date: null, description: "BAD", amount: 10, type: "expense" },
      { date: "2026-01-16", description: "GOOD", amount: "not a number", type: "expense" },
      { date: "2026-01-17", description: "NEGATIVE", amount: -50, type: "expense" },
      { date: "2026-01-18", description: "BAD TYPE", amount: 10, type: "refund" },
    ];
    const result = validateParsedTransactions(raw);
    expect(result).toHaveLength(1);
    expect(result[0].description).toBe("COSTCO");
  });

  it("defaults missing suggested_category to 'Other'", () => {
    const raw = [{ date: "2026-01-15", description: "UNKNOWN", amount: 10, type: "expense" }];
    const result = validateParsedTransactions(raw);
    expect(result[0].suggested_category).toBe("Other");
  });

  it("throws on non-array input", () => {
    expect(() => validateParsedTransactions("not an array")).toThrow("Expected array");
    expect(() => validateParsedTransactions({ a: 1 })).toThrow("Expected array");
  });

  it("throws on empty valid results", () => {
    expect(() => validateParsedTransactions([])).toThrow("No valid transactions found");
    expect(() => validateParsedTransactions([{ bad: true }])).toThrow("No valid transactions found");
  });
});

describe("Insights chat input validation", () => {
  it("rejects empty questions", () => {
    const validate = (q: string) => {
      if (!q || q.trim().length === 0) throw new Error("Question is required");
    };
    expect(() => validate("")).toThrow();
    expect(() => validate("   ")).toThrow();
    expect(() => validate("How can I save?")).not.toThrow();
  });

  it("rejects questions over 500 characters", () => {
    const validate = (q: string) => {
      if (q.length > 500) throw new Error("Question too long");
    };
    expect(() => validate("a".repeat(501))).toThrow();
    expect(() => validate("a".repeat(500))).not.toThrow();
  });
});
