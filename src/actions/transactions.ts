"use server";

import { auth } from "@clerk/nextjs/server";
import { supabase } from "@/lib/supabase";
import { revalidatePath } from "next/cache";
import { lastDayOfMonth } from "@/lib/utils";
import type { Transaction } from "@/types";

async function getUserId() {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");
  return userId;
}

export async function getTransactions(filters?: {
  categoryId?: string;
  accountId?: string;
  type?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
}): Promise<Transaction[]> {
  const userId = await getUserId();
  let query = supabase
    .from("transactions")
    .select("*, category:categories(*), account:accounts(*)")
    .eq("user_id", userId)
    .order("date", { ascending: false });

  if (filters?.categoryId) query = query.eq("category_id", filters.categoryId);
  if (filters?.accountId) query = query.eq("account_id", filters.accountId);
  if (filters?.type) query = query.eq("type", filters.type);
  if (filters?.startDate) query = query.gte("date", filters.startDate);
  if (filters?.endDate) query = query.lte("date", filters.endDate);
  if (filters?.search) query = query.ilike("description", `%${filters.search}%`);

  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function createTransactions(
  transactions: {
    statement_id?: string;
    account_id: string;
    category_id: string;
    date: string;
    description: string;
    amount: number;
    type: "income" | "expense";
    is_confirmed: boolean;
  }[]
) {
  const userId = await getUserId();
  const rows = transactions.map((t) => ({ ...t, user_id: userId }));
  const { error } = await supabase.from("transactions").insert(rows);
  if (error) throw error;
  revalidatePath("/transactions");
  revalidatePath("/");
}

export async function updateTransactionCategory(id: string, categoryId: string) {
  const userId = await getUserId();
  const { error } = await supabase
    .from("transactions")
    .update({ category_id: categoryId })
    .eq("id", id)
    .eq("user_id", userId);
  if (error) throw error;
  revalidatePath("/transactions");
  revalidatePath("/");
}

export async function bulkUpdateCategory(ids: string[], categoryId: string) {
  const userId = await getUserId();
  const { error } = await supabase
    .from("transactions")
    .update({ category_id: categoryId })
    .in("id", ids)
    .eq("user_id", userId);
  if (error) throw error;
  revalidatePath("/transactions");
  revalidatePath("/");
}

export async function deleteTransactions(ids: string[]) {
  const userId = await getUserId();
  const { error } = await supabase
    .from("transactions")
    .delete()
    .in("id", ids)
    .eq("user_id", userId);
  if (error) throw error;
  revalidatePath("/transactions");
  revalidatePath("/");
}

export async function checkDuplicates(
  accountId: string,
  transactions: { date: string; description: string; amount: number }[]
): Promise<number[]> {
  const userId = await getUserId();
  if (transactions.length === 0) return [];

  const dates = [...new Set(transactions.map((t) => t.date))];
  const { data: existing, error } = await supabase
    .from("transactions")
    .select("date, description, amount")
    .eq("user_id", userId)
    .eq("account_id", accountId)
    .eq("is_confirmed", true)
    .in("date", dates);

  if (error) throw error;
  if (!existing || existing.length === 0) return [];

  const existingSet = new Set(
    existing.map((e) => `${e.date}|${e.description.toLowerCase().trim()}|${Number(e.amount).toFixed(2)}`)
  );

  const duplicateIndices: number[] = [];
  for (let i = 0; i < transactions.length; i++) {
    const key = `${transactions[i].date}|${transactions[i].description.toLowerCase().trim()}|${transactions[i].amount.toFixed(2)}`;
    if (existingSet.has(key)) {
      duplicateIndices.push(i);
    }
  }

  return duplicateIndices;
}

export async function getMonthlyTotals(months: number = 12) {
  const userId = await getUserId();
  const { data, error } = await supabase
    .from("transactions")
    .select("date, amount, type, category:categories(name)")
    .eq("user_id", userId)
    .eq("is_confirmed", true)
    .order("date", { ascending: true });
  if (error) throw error;

  const now = new Date();
  const EXCLUDED = new Set(["Transfer", "Investments"]);
  const totalsMap = new Map<string, { income: number; expenses: number; investments: number }>();

  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    totalsMap.set(key, { income: 0, expenses: 0, investments: 0 });
  }

  for (const row of data ?? []) {
    const cat = row.category as unknown as { name: string } | null;
    const catName = cat?.name ?? "";
    if (catName === "Transfer") continue;

    const key = row.date.substring(0, 7);
    const entry = totalsMap.get(key);
    if (!entry) continue;

    if (catName === "Investments") {
      entry.investments += Number(row.amount);
    } else if (row.type === "income") {
      entry.income += Number(row.amount);
    } else {
      entry.expenses += Number(row.amount);
    }
  }

  return Array.from(totalsMap.entries()).map(([month, totals]) => ({
    month,
    ...totals,
  }));
}

export async function getCategoryBreakdown(month?: string) {
  const userId = await getUserId();
  const now = new Date();
  const targetMonth =
    month ?? `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const startDate = `${targetMonth}-01`;
  const endDate = lastDayOfMonth(targetMonth);

  const { data, error } = await supabase
    .from("transactions")
    .select("amount, type, category:categories(id, name, color)")
    .eq("user_id", userId)
    .eq("type", "expense")
    .eq("is_confirmed", true)
    .gte("date", startDate)
    .lte("date", endDate);

  if (error) throw error;

  const breakdown = new Map<string, { name: string; color: string; total: number }>();
  for (const row of data ?? []) {
    const cat = row.category as unknown as { id: string; name: string; color: string } | null;
    const name = cat?.name ?? "Uncategorized";
    if (name === "Transfer" || name === "Investments") continue;
    const color = cat?.color ?? "#94a3b8";
    const existing = breakdown.get(name) ?? { name, color, total: 0 };
    existing.total += Number(row.amount);
    breakdown.set(name, existing);
  }

  return Array.from(breakdown.values()).sort((a, b) => b.total - a.total);
}

export async function getTransactionsByTypeAndMonth(
  type: "income" | "expenses" | "investments",
  month: string
): Promise<{ id: string; date: string; description: string; amount: number; category: string; category_id: string }[]> {
  const userId = await getUserId();
  const startDate = `${month}-01`;
  const endDate = lastDayOfMonth(month);

  const { data, error } = await supabase
    .from("transactions")
    .select("id, date, description, amount, type, category_id, category:categories(name)")
    .eq("user_id", userId)
    .eq("is_confirmed", true)
    .gte("date", startDate)
    .lte("date", endDate)
    .order("date", { ascending: false });

  if (error) throw error;

  return (data ?? [])
    .filter((row) => {
      const cat = row.category as unknown as { name: string } | null;
      const catName = cat?.name ?? "Uncategorized";
      if (type === "income") return row.type === "income" && catName !== "Transfer" && catName !== "Investments";
      if (type === "investments") return catName === "Investments";
      return row.type === "expense" && catName !== "Transfer" && catName !== "Investments";
    })
    .map((row) => ({
      id: row.id,
      date: row.date,
      description: row.description,
      amount: Number(row.amount),
      category: (row.category as unknown as { name: string } | null)?.name ?? "Uncategorized",
      category_id: row.category_id,
    }));
}

export async function getTransactionsByCategoryAndMonth(
  categoryName: string,
  month: string
): Promise<{ id: string; date: string; description: string; amount: number; category: string; category_id: string }[]> {
  const userId = await getUserId();
  const startDate = `${month}-01`;
  const endDate = lastDayOfMonth(month);

  const { data, error } = await supabase
    .from("transactions")
    .select("id, date, description, amount, category_id, category:categories(name)")
    .eq("user_id", userId)
    .eq("type", "expense")
    .eq("is_confirmed", true)
    .gte("date", startDate)
    .lte("date", endDate)
    .order("date", { ascending: false });

  if (error) throw error;

  return (data ?? [])
    .filter((row) => {
      const cat = row.category as unknown as { name: string } | null;
      return (cat?.name ?? "Uncategorized") === categoryName;
    })
    .map((row) => ({
      id: row.id,
      date: row.date,
      description: row.description,
      amount: Number(row.amount),
      category: (row.category as unknown as { name: string } | null)?.name ?? "Uncategorized",
      category_id: row.category_id,
    }));
}
