"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Lightbulb,
  TrendingDown,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  MessageCircle,
  Send,
  Loader2,
  X,
} from "lucide-react";
import { askInsightsQuestion } from "@/actions/insights-chat";

const NEEDS = new Set([
  "Groceries",
  "Utilities",
  "Rent/Mortgage",
  "Healthcare",
  "Insurance",
  "Transportation",
  "Education",
  "Fees & Charges",
]);

const WANTS = new Set([
  "Dining",
  "Entertainment",
  "Shopping",
  "Subscriptions",
  "Travel",
  "Personal Care",
  "Gifts",
  "Donations",
]);

interface CategoryData {
  name: string;
  total: number;
}

interface Insight {
  icon: typeof Lightbulb;
  color: string;
  title: string;
  body: string;
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const SUGGESTED_QUESTIONS = [
  "How can I save more this month?",
  "Where am I overspending?",
  "Is my spending sustainable?",
  "What should I cut first?",
];

export function SpendingInsights({
  income,
  expenses,
  investments,
  categoryBreakdown,
  previousMonthExpenses,
}: {
  income: number;
  expenses: number;
  investments: number;
  categoryBreakdown: CategoryData[];
  previousMonthExpenses?: number;
}) {
  const [chatOpen, setChatOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const chatScrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const el = chatScrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, loading]);

  useEffect(() => {
    if (chatOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [chatOpen]);

  if (expenses === 0 && income === 0) return null;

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

  const fmt = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2 })}`;

  const topWants = categoryBreakdown
    .filter((c) => WANTS.has(c.name))
    .sort((a, b) => b.total - a.total);

  const insights: Insight[] = [];

  if (income > 0) {
    if (needsPct > 50) {
      insights.push({
        icon: AlertTriangle,
        color: "text-amber-600",
        title: "Needs are above 50% of expenses",
        body: `Your essentials (${needsPct.toFixed(0)}%) exceed the recommended 50% threshold from the 50/30/20 rule. Review if any "needs" can be reduced — e.g. cheaper phone plan, shop sales for groceries, or refinance insurance.`,
      });
    } else {
      insights.push({
        icon: CheckCircle2,
        color: "text-green-600",
        title: "Needs are well-controlled",
        body: `Essentials are ${needsPct.toFixed(0)}% of spending — within the 50% guideline. Keep it up!`,
      });
    }

    if (wantsPct > 30) {
      const excessWants = wantsTotal - income * 0.3;
      insights.push({
        icon: TrendingDown,
        color: "text-red-500",
        title: `Wants spending is high (${wantsPct.toFixed(0)}%)`,
        body: `Discretionary spending is above the 30% guideline. Cutting ${fmt(excessWants)} from wants would bring you in line.${topWants.length > 0 ? ` Your biggest wants: ${topWants.slice(0, 3).map((c) => `${c.name} (${fmt(c.total)})`).join(", ")}.` : ""}`,
      });
    }

    if (savingsRate < 0) {
      insights.push({
        icon: AlertTriangle,
        color: "text-red-600",
        title: "Spending exceeds income",
        body: `You spent ${fmt(Math.abs(net))} more than you earned. This gap is being covered by savings or credit — not sustainable long-term.`,
      });
    } else if (savingsRate < 20) {
      insights.push({
        icon: Lightbulb,
        color: "text-amber-500",
        title: `Savings rate is ${savingsRate.toFixed(0)}%`,
        body: `The 50/30/20 rule recommends saving at least 20% of income. You need to free up ${fmt(income * 0.2 - (income - expenses))} more to hit that target.`,
      });
    } else {
      insights.push({
        icon: CheckCircle2,
        color: "text-green-600",
        title: `Strong savings rate: ${savingsRate.toFixed(0)}%`,
        body: "You're saving 20%+ of your income — you're ahead of the 50/30/20 guideline!",
      });
    }

    if (investmentRate > 0) {
      insights.push({
        icon: TrendingUp,
        color: "text-emerald-600",
        title: `Investing ${investmentRate.toFixed(0)}% of income`,
        body: `You put ${fmt(investments)} into investments this month. Long-term compounding will make this your most powerful wealth-building tool.`,
      });
    }
  }

  if (previousMonthExpenses !== undefined && previousMonthExpenses > 0) {
    const diff = expenses - previousMonthExpenses;
    const diffPct = (diff / previousMonthExpenses) * 100;
    if (diff > 0) {
      insights.push({
        icon: TrendingUp,
        color: "text-red-500",
        title: `Expenses up ${diffPct.toFixed(0)}% vs last month`,
        body: `You spent ${fmt(diff)} more than last month (${fmt(previousMonthExpenses)}). Check if there were one-off purchases or if a habit is forming.`,
      });
    } else if (diff < 0) {
      insights.push({
        icon: TrendingDown,
        color: "text-green-600",
        title: `Expenses down ${Math.abs(diffPct).toFixed(0)}% vs last month`,
        body: `You saved ${fmt(Math.abs(diff))} compared to last month. Great discipline!`,
      });
    }
  }

  if (topWants.length > 0 && topWants[0].total > expenses * 0.15) {
    const top = topWants[0];
    insights.push({
      icon: Lightbulb,
      color: "text-blue-500",
      title: `${top.name} is your biggest want`,
      body: `At ${fmt(top.total)}, it's ${((top.total / expenses) * 100).toFixed(0)}% of total expenses. Could you set a monthly cap for ${top.name}?`,
    });
  }

  const insightStrings = insights.map((i) => `${i.title}: ${i.body}`);

  async function sendMessage(text: string) {
    if (!text.trim() || loading) return;
    const userMsg: ChatMessage = { role: "user", content: text.trim() };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const reply = await askInsightsQuestion(
        text.trim(),
        {
          income,
          expenses,
          investments,
          net,
          savingsRate,
          needsPct,
          wantsPct,
          categoryBreakdown,
          previousMonthExpenses,
          insights: insightStrings,
        },
        [...messages, userMsg].slice(-10)
      );
      setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Sorry, I couldn't process that. Please try again." },
      ]);
    } finally {
      setLoading(false);
    }
  }

  if (insights.length === 0) return null;

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Lightbulb className="h-5 w-5 text-amber-500" />
            <CardTitle className="text-lg">Spending Insights</CardTitle>
          </div>
          <Button
            variant={chatOpen ? "default" : "outline"}
            size="sm"
            onClick={() => setChatOpen(!chatOpen)}
          >
            <MessageCircle className="h-3.5 w-3.5 mr-1.5" />
            {chatOpen ? "Close Chat" : "Ask a Question"}
          </Button>
        </div>
        <div className="flex flex-wrap gap-2 mt-2">
          <Badge variant="outline" className="text-xs">
            Needs: {needsPct.toFixed(0)}%
          </Badge>
          <Badge variant="outline" className="text-xs">
            Wants: {wantsPct.toFixed(0)}%
          </Badge>
          <Badge variant="outline" className="text-xs">
            Savings rate: {savingsRate.toFixed(0)}%
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {insights.map((insight, i) => {
            const Icon = insight.icon;
            return (
              <div key={i} className="flex gap-3 rounded-lg border px-3 py-2.5">
                <Icon className={`h-4 w-4 mt-0.5 shrink-0 ${insight.color}`} />
                <div className="text-sm">
                  <p className="font-medium">{insight.title}</p>
                  <p className="text-muted-foreground mt-0.5">{insight.body}</p>
                </div>
              </div>
            );
          })}
        </div>
        <p className="text-[11px] text-muted-foreground mt-3">
          Based on the 50/30/20 budgeting rule: 50% needs, 30% wants, 20% savings.
        </p>

        {chatOpen && (
          <div className="mt-4 border rounded-lg overflow-hidden">
            <div className="bg-muted/30 px-3 py-2 border-b flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">
                Financial Advisor Chat
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={() => setChatOpen(false)}
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </div>

            <div ref={chatScrollRef} className="max-h-[300px] overflow-y-auto p-3 space-y-3">
              {messages.length === 0 && (
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground text-center">
                    Ask me anything about your spending, savings, or how to optimize your budget.
                  </p>
                  <div className="flex flex-wrap gap-1.5 justify-center">
                    {SUGGESTED_QUESTIONS.map((q, i) => (
                      <button
                        key={i}
                        className="text-xs px-2.5 py-1.5 rounded-full border bg-background hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
                        onClick={() => sendMessage(q)}
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((msg, i) => (
                <div
                  key={i}
                  className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${
                      msg.role === "user"
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted"
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex justify-start">
                  <div className="bg-muted rounded-lg px-3 py-2">
                    <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                  </div>
                </div>
              )}
              <div />
            </div>

            <form
              className="border-t flex items-center gap-2 p-2"
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(input);
              }}
            >
              <Input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about your spending..."
                className="h-8 text-sm"
                disabled={loading}
              />
              <Button
                type="submit"
                size="icon"
                className="h-8 w-8 shrink-0"
                disabled={!input.trim() || loading}
              >
                <Send className="h-3.5 w-3.5" />
              </Button>
            </form>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
