"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { AlertTriangle } from "lucide-react";

interface BudgetStatus {
  category?: { name: string; color: string } | null;
  monthly_limit: number;
  spent: number;
  percentage: number;
}

export function BudgetAlerts({ budgets }: { budgets: BudgetStatus[] }) {
  const alertBudgets = budgets.filter((b) => b.percentage >= 75);

  if (alertBudgets.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <AlertTriangle className="h-5 w-5 text-amber-500" />
          Budget Alerts
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {alertBudgets.map((b, i) => (
          <div key={i} className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <div
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: b.category?.color ?? "#94a3b8" }}
                />
                <span className="font-medium">
                  {b.category?.name ?? "Unknown"}
                </span>
              </div>
              <span
                className={
                  b.percentage >= 100 ? "text-red-600 font-semibold" : "text-amber-600"
                }
              >
                ${b.spent.toFixed(0)} / ${b.monthly_limit.toFixed(0)} ({b.percentage}%)
              </span>
            </div>
            <Progress
              value={Math.min(b.percentage, 100)}
              className={`h-2 ${
                b.percentage >= 100
                  ? "[&>div]:bg-red-500"
                  : "[&>div]:bg-amber-500"
              }`}
            />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
