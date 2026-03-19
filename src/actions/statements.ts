"use server";

import { auth } from "@clerk/nextjs/server";
import { supabase } from "@/lib/supabase";
import { openai, STATEMENT_PARSE_PROMPT } from "@/lib/openai";
import { revalidatePath } from "next/cache";
import * as XLSX from "xlsx";
import type { ParsedTransaction } from "@/types";

async function getUserId() {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");
  return userId;
}

type FileFormat = "image" | "pdf" | "csv" | "xlsx";

function detectFormat(filename: string): FileFormat {
  const ext = filename.split(".").pop()?.toLowerCase();
  if (ext === "pdf") return "pdf";
  if (ext === "csv") return "csv";
  if (ext === "xlsx" || ext === "xls") return "xlsx";
  return "image";
}

async function fileToText(file: File, format: FileFormat): Promise<string | null> {
  const arrayBuffer = await file.arrayBuffer();

  if (format === "csv") {
    const decoder = new TextDecoder("utf-8");
    return decoder.decode(arrayBuffer);
  }

  if (format === "xlsx") {
    const workbook = XLSX.read(arrayBuffer, { type: "array" });
    const sheets: string[] = [];
    for (const name of workbook.SheetNames) {
      const csv = XLSX.utils.sheet_to_csv(workbook.Sheets[name]);
      sheets.push(`--- Sheet: ${name} ---\n${csv}`);
    }
    return sheets.join("\n\n");
  }

  return null;
}

export async function uploadStatement(formData: FormData) {
  const userId = await getUserId();
  const file = formData.get("file") as File;
  const accountId = formData.get("accountId") as string;
  const month = Number(formData.get("month"));
  const year = Number(formData.get("year"));

  if (!file || !accountId || !month || !year) {
    throw new Error("Missing required fields");
  }

  if (month < 1 || month > 12) throw new Error("Month must be between 1 and 12");
  if (year < 2000 || year > 2100) throw new Error("Invalid year");

  const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20MB
  if (file.size > MAX_FILE_SIZE) throw new Error("File size exceeds 20MB limit");

  const fileExt = file.name.split(".").pop()?.toLowerCase();
  const filePath = `${userId}/${Date.now()}.${fileExt}`;
  const format = detectFormat(file.name);

  const { error: uploadError } = await supabase.storage
    .from("statements")
    .upload(filePath, file, { contentType: file.type });
  if (uploadError) throw uploadError;

  const { data: urlData } = supabase.storage
    .from("statements")
    .getPublicUrl(filePath);

  const { data: statement, error: insertError } = await supabase
    .from("statements")
    .insert({
      user_id: userId,
      account_id: accountId,
      image_url: urlData.publicUrl,
      month,
      year,
      status: "processing",
    })
    .select()
    .single();
  if (insertError) throw insertError;

  let fileBase64: string | undefined;
  let textContent: string | undefined;

  if (format === "pdf") {
    const arrayBuffer = await file.arrayBuffer();
    fileBase64 = Buffer.from(arrayBuffer).toString("base64");
  } else if (format === "csv" || format === "xlsx") {
    textContent = (await fileToText(file, format)) ?? undefined;
  }

  return {
    statementId: statement.id,
    imageUrl: urlData.publicUrl,
    format,
    fileBase64,
    textContent,
  };
}

export async function parseStatement(
  imageUrl: string,
  format: FileFormat = "image",
  fileBase64?: string,
  textContent?: string
): Promise<ParsedTransaction[]> {
  const userId = await getUserId();

  const { data: rules } = await supabase
    .from("category_rules")
    .select("match_pattern, category:categories(name)")
    .eq("user_id", userId);

  let messages: Parameters<typeof openai.chat.completions.create>[0]["messages"];

  if (textContent) {
    messages = [
      {
        role: "user",
        content: `${STATEMENT_PARSE_PROMPT}\n\nHere is the statement data:\n\n${textContent}`,
      },
    ];
  } else if (format === "pdf" && fileBase64) {
    messages = [
      {
        role: "user",
        content: [
          { type: "text", text: STATEMENT_PARSE_PROMPT },
          {
            type: "file",
            file: {
              filename: "statement.pdf",
              file_data: `data:application/pdf;base64,${fileBase64}`,
            },
          },
        ] as Parameters<typeof openai.chat.completions.create>[0]["messages"][0]["content"],
      },
    ];
  } else {
    messages = [
      {
        role: "user",
        content: [
          { type: "text", text: STATEMENT_PARSE_PROMPT },
          { type: "image_url", image_url: { url: imageUrl } },
        ],
      },
    ];
  }

  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    messages,
    max_tokens: 16384,
    temperature: 0,
  });

  const responseContent = response.choices[0]?.message?.content ?? "[]";
  let parsed: ParsedTransaction[];

  try {
    const cleaned = responseContent
      .replace(/```json?\n?/g, "")
      .replace(/```/g, "")
      .trim();
    const raw = JSON.parse(cleaned);
    if (!Array.isArray(raw)) throw new Error("Expected array");

    parsed = raw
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
        type: item.type as "income" | "expense",
        suggested_category: typeof item.suggested_category === "string" ? item.suggested_category : "Other",
      }));

    if (parsed.length === 0) {
      throw new Error("No valid transactions found in AI response");
    }
  } catch (e) {
    if (e instanceof Error && e.message.includes("No valid transactions")) throw e;
    throw new Error("Failed to parse AI response. Please try again.");
  }

  if (rules && Array.isArray(rules)) {
    for (const txn of parsed) {
      for (const rule of rules) {
        const r = rule as { match_pattern: string; category: unknown };
        const cat = r.category as { name: string } | null;
        if (
          cat &&
          txn.description
            .toLowerCase()
            .includes(r.match_pattern.toLowerCase())
        ) {
          txn.suggested_category = cat.name;
          break;
        }
      }
    }
  }

  return parsed;
}

export async function updateStatementStatus(
  id: string,
  status: "completed" | "failed"
) {
  const userId = await getUserId();
  const { error } = await supabase
    .from("statements")
    .update({ status })
    .eq("id", id)
    .eq("user_id", userId);
  if (error) throw error;
  revalidatePath("/upload");
}

export async function getStatements(): Promise<
  {
    id: string;
    account_id: string;
    account_name: string;
    month: number;
    year: number;
    status: string;
    created_at: string;
    transaction_count: number;
  }[]
> {
  const userId = await getUserId();
  const { data, error } = await supabase
    .from("statements")
    .select("id, account_id, month, year, status, created_at, account:accounts(name)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw error;

  const stmtIds = (data ?? []).map((s) => s.id);
  let txnCounts: Record<string, number> = {};
  if (stmtIds.length > 0) {
    const { data: txns } = await supabase
      .from("transactions")
      .select("statement_id")
      .eq("user_id", userId)
      .in("statement_id", stmtIds);

    for (const t of txns ?? []) {
      if (t.statement_id) {
        txnCounts[t.statement_id] = (txnCounts[t.statement_id] ?? 0) + 1;
      }
    }
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    account_id: row.account_id,
    account_name: (row.account as unknown as { name: string } | null)?.name ?? "Unknown",
    month: row.month,
    year: row.year,
    status: row.status,
    created_at: row.created_at,
    transaction_count: txnCounts[row.id] ?? 0,
  }));
}

export async function updateStatementMonth(id: string, month: number, year: number) {
  const userId = await getUserId();
  const { error } = await supabase
    .from("statements")
    .update({ month, year })
    .eq("id", id)
    .eq("user_id", userId);
  if (error) throw error;
  revalidatePath("/upload");
}

export async function deleteStatement(id: string) {
  const userId = await getUserId();
  const { error } = await supabase
    .from("statements")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);
  if (error) throw error;
  revalidatePath("/upload");
}

export async function cleanupStaleStatements(): Promise<number> {
  const userId = await getUserId();
  const { data, error } = await supabase
    .from("statements")
    .delete()
    .eq("user_id", userId)
    .in("status", ["processing", "failed"])
    .select("id");
  if (error) throw error;
  revalidatePath("/upload");
  return data?.length ?? 0;
}

export async function getUploadCoverage(): Promise<
  { account_id: string; account_name: string; month: number; year: number; status: string }[]
> {
  const userId = await getUserId();
  const { data, error } = await supabase
    .from("statements")
    .select("account_id, month, year, status, account:accounts(name)")
    .eq("user_id", userId)
    .eq("status", "completed")
    .order("year", { ascending: false })
    .order("month", { ascending: false });

  if (error) throw error;

  return (data ?? []).map((row) => ({
    account_id: row.account_id,
    account_name: (row.account as unknown as { name: string } | null)?.name ?? "Unknown",
    month: row.month,
    year: row.year,
    status: row.status,
  }));
}
