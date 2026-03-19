import { describe, it, expect } from "vitest";

/**
 * These tests verify the financial calculation logic used throughout
 * the dashboard without requiring database or auth dependencies.
 * The functions are extracted from the component logic.
 */

const NEEDS = new Set([
  "Groceries", "Utilities", "Rent/Mortgage", "Healthcare",
  "Insurance", "Transportation", "Education", "Fees & Charges",
]);

const WANTS = new Set([
  "Dining", "Entertainment", "Shopping", "Subscriptions",
  "Travel", "Personal Care", "Gifts", "Donations",
]);

interface CategoryData { name: string; total: number }

function computeInsightsMetrics(
  income: number,
  expenses: number,
  investments: number,
  categoryBreakdown: CategoryData[]
) {
  const needsTotal = categoryBreakdown
    .filter((c) => NEEDS.has(c.name))
    .reduce((s, c) => s + c.total, 0);
  const wantsTotal = categoryBreakdown
    .filter((c) => WANTS.has(c.name))
    .reduce((s, c) => s + c.total, 0);

  const needsPct = income > 0 ? (needsTotal / income) * 100 : 0;
  const wantsPct = income > 0 ? (wantsTotal / income) * 100 : 0;
  const savingsRate = income > 0 ? ((income - expenses) / income) * 100 : 0;
  const investmentRate = income > 0 ? (investments / income) * 100 : 0;
  const net = income - expenses;

  return { needsTotal, wantsTotal, needsPct, wantsPct, savingsRate, investmentRate, net };
}

describe("Net Savings calculation", () => {
  it("is income minus expenses (investments excluded)", () => {
    expect(computeInsightsMetrics(10000, 8000, 2000, []).net).toBe(2000);
  });

  it("can be negative when overspending", () => {
    expect(computeInsightsMetrics(5000, 7000, 0, []).net).toBe(-2000);
  });

  it("is zero when income equals expenses", () => {
    expect(computeInsightsMetrics(5000, 5000, 0, []).net).toBe(0);
  });
});

describe("50/30/20 rule calculations", () => {
  const breakdown: CategoryData[] = [
    { name: "Groceries", total: 500 },
    { name: "Rent/Mortgage", total: 2000 },
    { name: "Utilities", total: 200 },
    { name: "Dining", total: 800 },
    { name: "Entertainment", total: 400 },
    { name: "Shopping", total: 300 },
    { name: "Fees & Charges", total: 100 },
  ];

  it("uses income as denominator, not expenses", () => {
    const income = 10000;
    const expenses = 4300; // sum of all above
    const result = computeInsightsMetrics(income, expenses, 0, breakdown);

    // Needs: Groceries(500) + Rent(2000) + Utilities(200) + Fees(100) = 2800
    expect(result.needsTotal).toBe(2800);
    expect(result.needsPct).toBeCloseTo(28); // 2800/10000 = 28%

    // Wants: Dining(800) + Entertainment(400) + Shopping(300) = 1500
    expect(result.wantsTotal).toBe(1500);
    expect(result.wantsPct).toBeCloseTo(15); // 1500/10000 = 15%
  });

  it("computes correct savings rate", () => {
    const result = computeInsightsMetrics(10000, 7000, 1000, breakdown);
    expect(result.savingsRate).toBeCloseTo(30); // (10000-7000)/10000 = 30%
  });

  it("savings rate is negative when overspending", () => {
    const result = computeInsightsMetrics(5000, 6000, 0, breakdown);
    expect(result.savingsRate).toBeCloseTo(-20); // (5000-6000)/5000 = -20%
  });

  it("investment rate is correct", () => {
    const result = computeInsightsMetrics(10000, 7000, 2000, breakdown);
    expect(result.investmentRate).toBeCloseTo(20); // 2000/10000 = 20%
  });

  it("handles zero income gracefully", () => {
    const result = computeInsightsMetrics(0, 500, 0, breakdown);
    expect(result.needsPct).toBe(0);
    expect(result.wantsPct).toBe(0);
    expect(result.savingsRate).toBe(0);
    expect(result.investmentRate).toBe(0);
  });
});

describe("Category classification", () => {
  it("classifies Fees & Charges as needs", () => {
    expect(NEEDS.has("Fees & Charges")).toBe(true);
  });

  it("classifies Donations as wants", () => {
    expect(WANTS.has("Donations")).toBe(true);
  });

  it("does not classify Transfer, Investments, Income, or Other as needs or wants", () => {
    for (const cat of ["Transfer", "Investments", "Income", "Other"]) {
      expect(NEEDS.has(cat)).toBe(false);
      expect(WANTS.has(cat)).toBe(false);
    }
  });

  it("every expense category is classified as either need or want", () => {
    const expenseCategories = [
      "Groceries", "Dining", "Transportation", "Utilities", "Entertainment",
      "Shopping", "Healthcare", "Insurance", "Rent/Mortgage", "Subscriptions",
      "Travel", "Education", "Personal Care", "Gifts", "Donations", "Fees & Charges",
    ];
    for (const cat of expenseCategories) {
      expect(NEEDS.has(cat) || WANTS.has(cat)).toBe(true);
    }
  });
});

describe("Transaction type filtering logic", () => {
  interface TxnRow { type: string; catName: string }

  function filterByType(type: "income" | "expenses" | "investments", row: TxnRow) {
    if (type === "income") return row.type === "income" && row.catName !== "Transfer" && row.catName !== "Investments";
    if (type === "investments") return row.catName === "Investments";
    return row.type === "expense" && row.catName !== "Transfer" && row.catName !== "Investments";
  }

  it("income excludes Transfer category", () => {
    expect(filterByType("income", { type: "income", catName: "Transfer" })).toBe(false);
  });

  it("income excludes Investments category", () => {
    expect(filterByType("income", { type: "income", catName: "Investments" })).toBe(false);
  });

  it("income includes regular income", () => {
    expect(filterByType("income", { type: "income", catName: "Income" })).toBe(true);
  });

  it("expenses excludes Transfer", () => {
    expect(filterByType("expenses", { type: "expense", catName: "Transfer" })).toBe(false);
  });

  it("expenses excludes Investments", () => {
    expect(filterByType("expenses", { type: "expense", catName: "Investments" })).toBe(false);
  });

  it("expenses includes regular expense", () => {
    expect(filterByType("expenses", { type: "expense", catName: "Groceries" })).toBe(true);
  });

  it("investments matches by category regardless of type", () => {
    expect(filterByType("investments", { type: "expense", catName: "Investments" })).toBe(true);
    expect(filterByType("investments", { type: "income", catName: "Investments" })).toBe(true);
  });

  it("investment dividend doesn't appear in income", () => {
    const row = { type: "income", catName: "Investments" };
    expect(filterByType("income", row)).toBe(false);
    expect(filterByType("investments", row)).toBe(true);
  });
});

describe("Duplicate detection logic", () => {
  function buildKey(t: { date: string; description: string; amount: number }) {
    return `${t.date}|${t.description.toLowerCase().trim()}|${t.amount.toFixed(2)}`;
  }

  it("matches identical transactions", () => {
    const a = { date: "2026-01-15", description: "COSTCO", amount: 52.34 };
    const b = { date: "2026-01-15", description: "COSTCO", amount: 52.34 };
    expect(buildKey(a)).toBe(buildKey(b));
  });

  it("is case-insensitive on description", () => {
    const a = { date: "2026-01-15", description: "Costco Wholesale", amount: 52.34 };
    const b = { date: "2026-01-15", description: "costco wholesale", amount: 52.34 };
    expect(buildKey(a)).toBe(buildKey(b));
  });

  it("trims whitespace in descriptions", () => {
    const a = { date: "2026-01-15", description: "  COSTCO  ", amount: 52.34 };
    const b = { date: "2026-01-15", description: "COSTCO", amount: 52.34 };
    expect(buildKey(a)).toBe(buildKey(b));
  });

  it("distinguishes different dates", () => {
    const a = { date: "2026-01-15", description: "COSTCO", amount: 52.34 };
    const b = { date: "2026-01-16", description: "COSTCO", amount: 52.34 };
    expect(buildKey(a)).not.toBe(buildKey(b));
  });

  it("distinguishes different amounts", () => {
    const a = { date: "2026-01-15", description: "COSTCO", amount: 52.34 };
    const b = { date: "2026-01-15", description: "COSTCO", amount: 52.35 };
    expect(buildKey(a)).not.toBe(buildKey(b));
  });
});
