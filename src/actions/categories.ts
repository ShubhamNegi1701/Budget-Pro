"use server";

import { auth } from "@clerk/nextjs/server";
import { supabase } from "@/lib/supabase";
import { revalidatePath } from "next/cache";
import { DEFAULT_CATEGORIES } from "@/lib/constants";
import type { Category, CategoryRule } from "@/types";

async function getUserId() {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");
  return userId;
}

export async function getCategories(): Promise<Category[]> {
  const userId = await getUserId();
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .eq("user_id", userId)
    .order("name");
  if (error) throw error;
  return data ?? [];
}

export async function ensureDefaultCategories(): Promise<Category[]> {
  const userId = await getUserId();
  const { data: existing } = await supabase
    .from("categories")
    .select("id")
    .eq("user_id", userId)
    .limit(1);

  if (existing && existing.length > 0) {
    return getCategories();
  }

  const rows = DEFAULT_CATEGORIES.map((cat) => ({
    user_id: userId,
    name: cat.name,
    icon: cat.icon,
    color: cat.color,
    is_default: true,
  }));

  const { error } = await supabase.from("categories").insert(rows);
  if (error) throw error;
  return getCategories();
}

export async function createCategory(name: string, icon: string, color: string) {
  const userId = await getUserId();
  const { data, error } = await supabase
    .from("categories")
    .insert({ user_id: userId, name, icon, color, is_default: false })
    .select()
    .single();
  if (error) throw error;
  revalidatePath("/categories");
  return data;
}

export async function updateCategory(id: string, name: string, icon: string, color: string) {
  const userId = await getUserId();
  const { error } = await supabase
    .from("categories")
    .update({ name, icon, color })
    .eq("id", id)
    .eq("user_id", userId);
  if (error) throw error;
  revalidatePath("/categories");
}

export async function deleteCategory(id: string) {
  const userId = await getUserId();
  const { error } = await supabase
    .from("categories")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);
  if (error) throw error;
  revalidatePath("/categories");
}

// ---- Category Rules ----

export async function getCategoryRules(): Promise<CategoryRule[]> {
  const userId = await getUserId();
  const { data, error } = await supabase
    .from("category_rules")
    .select("*, category:categories(*)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function createCategoryRule(matchPattern: string, categoryId: string) {
  const userId = await getUserId();
  const { data, error } = await supabase
    .from("category_rules")
    .insert({ user_id: userId, match_pattern: matchPattern, category_id: categoryId })
    .select()
    .single();
  if (error) throw error;
  revalidatePath("/categories");
  return data;
}

export async function deleteCategoryRule(id: string) {
  const userId = await getUserId();
  const { error } = await supabase
    .from("category_rules")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);
  if (error) throw error;
  revalidatePath("/categories");
}
