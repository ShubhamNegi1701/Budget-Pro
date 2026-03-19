"use server";

import { auth } from "@clerk/nextjs/server";
import { supabase } from "@/lib/supabase";
import { revalidatePath } from "next/cache";
import type { Account, AccountType } from "@/types";

async function getUserId() {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");
  return userId;
}

export async function getAccounts(): Promise<Account[]> {
  const userId = await getUserId();
  const { data, error } = await supabase
    .from("accounts")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function createAccount(name: string, type: AccountType) {
  const userId = await getUserId();
  const { data, error } = await supabase
    .from("accounts")
    .insert({ user_id: userId, name, type })
    .select()
    .single();
  if (error) throw error;
  revalidatePath("/accounts");
  return data;
}

export async function updateAccount(id: string, name: string, type: AccountType) {
  const userId = await getUserId();
  const { error } = await supabase
    .from("accounts")
    .update({ name, type })
    .eq("id", id)
    .eq("user_id", userId);
  if (error) throw error;
  revalidatePath("/accounts");
}

export async function deleteAccount(id: string) {
  const userId = await getUserId();
  const { error } = await supabase
    .from("accounts")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);
  if (error) throw error;
  revalidatePath("/accounts");
}
