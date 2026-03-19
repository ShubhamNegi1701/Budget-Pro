"use server";

import { auth } from "@clerk/nextjs/server";
import { supabase } from "@/lib/supabase";
import { revalidatePath } from "next/cache";
import { lastDayOfMonth } from "@/lib/utils";
import type { Budget } from "@/types";

async function getUserId() {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");
  return userId;
}

export async function getBudgets(): Promise<Budget[]> {
  const userId = await getUserId();
  const { data, error } = await supabase
    .from("budgets")
    .select("*, category:categories(*)")
    .eq("user_id", userId)
    .order("created_at");
  if (error) throw error;
  return data ?? [];
}

export async function upsertBudget(categoryId: string, monthlyLimit: number) {
  const userId = await getUserId();
  const { data: existing } = await supabase
    .from("budgets")
    .select("id")
    .eq("user_id", userId)
    .eq("category_id", categoryId)
    .single();

  if (existing) {
    const { error } = await supabase
      .from("budgets")
      .update({ monthly_limit: monthlyLimit })
      .eq("id", existing.id)
      .eq("user_id", userId);
    if (error) throw error;
  } else {
    const { error } = await supabase
      .from("budgets")
      .insert({ user_id: userId, category_id: categoryId, monthly_limit: monthlyLimit });
    if (error) throw error;
  }

  revalidatePath("/budgets");
  revalidatePath("/");
}

export async function deleteBudget(id: string) {
  const userId = await getUserId();
  const { error } = await supabase
    .from("budgets")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);
  if (error) throw error;
  revalidatePath("/budgets");
  revalidatePath("/");
}

export async function getBudgetProgress(month?: string) {
  const userId = await getUserId();
  const now = new Date();
  const targetMonth =
    month ?? `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const startDate = `${targetMonth}-01`;
  const endDate = lastDayOfMonth(targetMonth);

  const { data: budgets, error: budgetError } = await supabase
    .from("budgets")
    .select("*, category:categories(*)")
    .eq("user_id", userId);
  if (budgetError) throw budgetError;

  const { data: transactions, error: txnError } = await supabase
    .from("transactions")
    .select("category_id, amount")
    .eq("user_id", userId)
    .eq("type", "expense")
    .eq("is_confirmed", true)
    .gte("date", startDate)
    .lte("date", endDate);
  if (txnError) throw txnError;

  const spentMap = new Map<string, number>();
  for (const t of transactions ?? []) {
    const current = spentMap.get(t.category_id) ?? 0;
    spentMap.set(t.category_id, current + Number(t.amount));
  }

  return (budgets ?? []).map((budget) => ({
    ...budget,
    spent: spentMap.get(budget.category_id) ?? 0,
    percentage: budget.monthly_limit > 0
      ? Math.round(((spentMap.get(budget.category_id) ?? 0) / budget.monthly_limit) * 100)
      : 0,
  }));
}
