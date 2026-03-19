"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { BudgetForm } from "./budget-form";
import { getBudgetProgress, deleteBudget } from "@/actions/budgets";
import { ensureDefaultCategories } from "@/actions/categories";
import { toast } from "sonner";
import { Trash2, Target, Loader2 } from "lucide-react";
import type { Category } from "@/types";

interface BudgetWithProgress {
  id: string;
  category_id: string;
  monthly_limit: number;
  spent: number;
  percentage: number;
  category?: { name: string; color: string; icon: string } | null;
}

export function BudgetList() {
  const [budgets, setBudgets] = useState<BudgetWithProgress[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    try {
      const [bp, cats] = await Promise.all([
        getBudgetProgress(),
        ensureDefaultCategories(),
      ]);
      setBudgets(bp as BudgetWithProgress[]);
      setCategories(cats);
    } catch {
      toast.error("Failed to load budgets");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleDelete(id: string) {
    try {
      await deleteBudget(id);
      toast.success("Budget removed");
      load();
    } catch {
      toast.error("Failed to delete budget");
    }
  }

  function getStatusColor(percentage: number) {
    if (percentage >= 100) return "text-red-600";
    if (percentage >= 75) return "text-amber-600";
    return "text-green-600";
  }

  function getProgressColor(percentage: number) {
    if (percentage >= 100) return "[&>div]:bg-red-500";
    if (percentage >= 75) return "[&>div]:bg-amber-500";
    return "[&>div]:bg-green-500";
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (budgets.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <Target className="h-12 w-12 text-muted-foreground mb-4" />
          <p className="text-muted-foreground text-lg">No budgets set</p>
          <p className="text-muted-foreground text-sm mb-4">
            Set monthly spending limits for your categories.
          </p>
          <BudgetForm categories={categories} onSuccess={load} />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {budgets.map((budget) => (
        <Card key={budget.id}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div className="flex items-center gap-2">
              <div
                className="h-4 w-4 rounded-full"
                style={{
                  backgroundColor: budget.category?.color ?? "#94a3b8",
                }}
              />
              <CardTitle className="text-base">
                {budget.category?.name ?? "Unknown"}
              </CardTitle>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => handleDelete(budget.id)}
            >
              <Trash2 className="h-3.5 w-3.5 text-destructive" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">
                ${budget.spent.toFixed(2)} of ${budget.monthly_limit.toFixed(2)}
              </span>
              <span className={`font-semibold ${getStatusColor(budget.percentage)}`}>
                {budget.percentage}%
              </span>
            </div>
            <Progress
              value={Math.min(budget.percentage, 100)}
              className={`h-3 ${getProgressColor(budget.percentage)}`}
            />
            <p className="text-xs text-muted-foreground">
              {budget.percentage >= 100
                ? `Over budget by $${(budget.spent - budget.monthly_limit).toFixed(2)}`
                : `$${(budget.monthly_limit - budget.spent).toFixed(2)} remaining`}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
