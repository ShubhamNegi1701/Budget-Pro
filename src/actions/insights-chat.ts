"use server";

import { auth } from "@clerk/nextjs/server";
import { openai } from "@/lib/openai";

async function requireAuth() {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");
}

interface FinancialContext {
  income: number;
  expenses: number;
  investments: number;
  net: number;
  savingsRate: number;
  needsPct: number;
  wantsPct: number;
  categoryBreakdown: { name: string; total: number }[];
  previousMonthExpenses?: number;
  insights: string[];
}

export async function askInsightsQuestion(
  question: string,
  context: FinancialContext,
  history: { role: "user" | "assistant"; content: string }[]
): Promise<string> {
  await requireAuth();

  if (!question || question.trim().length === 0) throw new Error("Question is required");
  if (question.length > 500) throw new Error("Question too long (max 500 characters)");
  if (history.length > 20) history = history.slice(-20);

  const fmt = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2 })}`;

  const systemPrompt = `You are a friendly, knowledgeable personal finance advisor embedded in a budgeting app called CashFlow. The user is looking at their monthly spending dashboard and wants to understand their finances better.

Here is their financial snapshot for the selected month:
- Income: ${fmt(context.income)}
- Expenses: ${fmt(context.expenses)}
- Investments: ${fmt(context.investments)}
- Net Savings (Income − Expenses): ${fmt(context.net)}
- Savings Rate: ${context.savingsRate.toFixed(1)}%
- Needs (% of expenses): ${context.needsPct.toFixed(1)}%
- Wants (% of expenses): ${context.wantsPct.toFixed(1)}%
${context.previousMonthExpenses !== undefined ? `- Last month's expenses: ${fmt(context.previousMonthExpenses)}` : ""}

Category breakdown (expense categories, sorted by amount):
${context.categoryBreakdown.map((c) => `  - ${c.name}: ${fmt(c.total)}`).join("\n")}

Auto-generated insights:
${context.insights.map((i) => `  • ${i}`).join("\n")}

Guidelines:
- Be concise (2-4 sentences usually). Use bullet points for lists.
- Reference the user's ACTUAL numbers — don't be generic.
- When the user asks "how can I save more", point to their specific top spending categories and suggest realistic cuts.
- Use the 50/30/20 rule as a framework when relevant.
- Be encouraging but honest. If they're overspending, say so kindly.
- You can do math with their numbers (e.g. "if you cut Dining by 30%, you'd save $X").
- Don't repeat the full financial snapshot unless asked. The user can see it on screen.
- If the question is not about finances, politely redirect.`;

  const messages: Parameters<typeof openai.chat.completions.create>[0]["messages"] = [
    { role: "system", content: systemPrompt },
    ...history.map((m) => ({ role: m.role as "user" | "assistant", content: m.content })),
    { role: "user", content: question },
  ];

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages,
    max_tokens: 500,
    temperature: 0.7,
  });

  return response.choices[0]?.message?.content ?? "Sorry, I couldn't generate a response. Please try again.";
}
