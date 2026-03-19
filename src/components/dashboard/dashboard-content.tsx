"use client";

import { useEffect, useState, useCallback } from "react";
import { SummaryCards } from "./summary-cards";
import { SpendingPieChart } from "./spending-pie-chart";
import { MonthlyBarChart } from "./monthly-bar-chart";
import { SpendingTrendChart } from "./spending-trend-chart";
import { SpendingInsights } from "./spending-insights";
import { BudgetAlerts } from "./budget-alerts";
import { MonthSelector } from "./month-selector";
import { getMonthlyTotals, getCategoryBreakdown } from "@/actions/transactions";
import { getBudgetProgress } from "@/actions/budgets";
import { Loader2 } from "lucide-react";

function getCurrentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export function DashboardContent() {
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth);
  const [monthlyTotals, setMonthlyTotals] = useState<
    { month: string; income: number; expenses: number; investments: number }[]
  >([]);
  const [categoryBreakdown, setCategoryBreakdown] = useState<
    { name: string; color: string; total: number }[]
  >([]);
  const [budgetProgress, setBudgetProgress] = useState<
    {
      category?: { name: string; color: string } | null;
      monthly_limit: number;
      spent: number;
      percentage: number;
    }[]
  >([]);

  const loadMonthData = useCallback(async (month: string) => {
    try {
      const [breakdown, budgets] = await Promise.all([
        getCategoryBreakdown(month),
        getBudgetProgress(month),
      ]);
      setCategoryBreakdown(breakdown);
      setBudgetProgress(budgets);
    } catch {
      // Graceful fallback
    }
  }, []);

  useEffect(() => {
    async function loadAll() {
      try {
        const [totals, breakdown, budgets] = await Promise.all([
          getMonthlyTotals(12),
          getCategoryBreakdown(selectedMonth),
          getBudgetProgress(selectedMonth),
        ]);
        setMonthlyTotals(totals);
        setCategoryBreakdown(breakdown);
        setBudgetProgress(budgets);
      } catch {
        // Dashboard loads gracefully even with empty data
      } finally {
        setLoading(false);
      }
    }
    loadAll();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function handleMonthChange(month: string) {
    setSelectedMonth(month);
    loadMonthData(month);
  }

  const handleCategoryChange = useCallback(async () => {
    const [totals, breakdown, budgets] = await Promise.all([
      getMonthlyTotals(12),
      getCategoryBreakdown(selectedMonth),
      getBudgetProgress(selectedMonth),
    ]);
    setMonthlyTotals(totals);
    setCategoryBreakdown(breakdown);
    setBudgetProgress(budgets);
  }, [selectedMonth]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const selectedTotals = monthlyTotals.find((t) => t.month === selectedMonth);
  const income = selectedTotals?.income ?? 0;
  const expenses = selectedTotals?.expenses ?? 0;
  const investments = selectedTotals?.investments ?? 0;

  const prevMonthKey = (() => {
    const [y, m] = selectedMonth.split("-").map(Number);
    const d = new Date(y, m - 2, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  })();
  const prevTotals = monthlyTotals.find((t) => t.month === prevMonthKey);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-end">
        <MonthSelector value={selectedMonth} onChange={handleMonthChange} />
      </div>

      <SummaryCards income={income} expenses={expenses} investments={investments} selectedMonth={selectedMonth} onCategoryChange={handleCategoryChange} />

      <BudgetAlerts budgets={budgetProgress} />

      <SpendingInsights
        income={income}
        expenses={expenses}
        investments={investments}
        categoryBreakdown={categoryBreakdown}
        previousMonthExpenses={prevTotals?.expenses}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <SpendingPieChart data={categoryBreakdown} selectedMonth={selectedMonth} onCategoryChange={handleCategoryChange} />
        <MonthlyBarChart data={monthlyTotals} />
      </div>

      <SpendingTrendChart data={monthlyTotals} />
    </div>
  );
}
