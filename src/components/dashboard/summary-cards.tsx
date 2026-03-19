"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TrendingUp, TrendingDown, Wallet, LineChart, Loader2, Info } from "lucide-react";
import { getTransactionsByTypeAndMonth, updateTransactionCategory } from "@/actions/transactions";
import { getCategories } from "@/actions/categories";
import { toast } from "sonner";

type CardType = "income" | "expenses" | "investments";
type DialogMode = { kind: "drill"; type: CardType; label: string; transactions: DrillTxn[] } | { kind: "explain" } | null;

interface DrillTxn {
  id: string;
  date: string;
  description: string;
  amount: number;
  category: string;
  category_id: string;
}

interface CategoryOption {
  id: string;
  name: string;
}

export function SummaryCards({
  income,
  expenses,
  investments,
  selectedMonth,
  onCategoryChange,
}: {
  income: number;
  expenses: number;
  investments: number;
  selectedMonth?: string;
  onCategoryChange?: () => void;
}) {
  const net = income - expenses;
  const [dialog, setDialog] = useState<DialogMode>(null);
  const [drillLoading, setDrillLoading] = useState(false);
  const [categories, setCategories] = useState<CategoryOption[]>([]);

  useEffect(() => {
    getCategories().then((cats) =>
      setCategories(cats.map((c) => ({ id: c.id, name: c.name })))
    );
  }, []);

  async function handleCardClick(type: CardType, label: string) {
    if (!selectedMonth) return;
    setDrillLoading(true);
    setDialog({ kind: "drill", type, label, transactions: [] });
    try {
      const txns = await getTransactionsByTypeAndMonth(type, selectedMonth);
      setDialog({ kind: "drill", type, label, transactions: txns });
    } catch {
      setDialog(null);
    } finally {
      setDrillLoading(false);
    }
  }

  async function handleCategoryEdit(txnId: string, newCategoryId: string) {
    try {
      await updateTransactionCategory(txnId, newCategoryId);
      const newCat = categories.find((c) => c.id === newCategoryId);
      setDialog((prev) => {
        if (!prev || prev.kind !== "drill") return prev;
        return {
          ...prev,
          transactions: prev.transactions.map((t) =>
            t.id === txnId
              ? { ...t, category_id: newCategoryId, category: newCat?.name ?? t.category }
              : t
          ),
        };
      });
      toast.success("Category updated");
      onCategoryChange?.();
    } catch {
      toast.error("Failed to update category");
    }
  }

  const fmt = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2 })}`;
  const cardClass = "cursor-pointer transition-shadow hover:shadow-md";
  const drillDown = dialog?.kind === "drill" ? dialog : null;

  return (
    <>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className={cardClass} onClick={() => handleCardClick("income", "Income")}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Income
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-green-600">+{fmt(income)}</p>
          </CardContent>
        </Card>
        <Card className={cardClass} onClick={() => handleCardClick("expenses", "Expenses")}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Expenses
            </CardTitle>
            <TrendingDown className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-red-600">-{fmt(expenses)}</p>
          </CardContent>
        </Card>
        <Card className={cardClass} onClick={() => handleCardClick("investments", "Investments")}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Investments
            </CardTitle>
            <LineChart className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-emerald-600">{fmt(investments)}</p>
          </CardContent>
        </Card>
        <Card
          className={cardClass}
          onClick={() => setDialog({ kind: "explain" })}
        >
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Net Savings
            </CardTitle>
            <div className="flex items-center gap-1">
              <Info className="h-3.5 w-3.5 text-muted-foreground" />
              <Wallet className="h-4 w-4 text-primary" />
            </div>
          </CardHeader>
          <CardContent>
            <p
              className={`text-2xl font-bold ${
                net >= 0 ? "text-green-600" : "text-red-600"
              }`}
            >
              {net >= 0 ? "+" : "-"}{fmt(Math.abs(net))}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Net Savings explanation dialog */}
      <Dialog open={dialog?.kind === "explain"} onOpenChange={() => setDialog(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>How Net Savings is calculated</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Income</span>
                <span className="font-mono text-green-600">+{fmt(income)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Expenses</span>
                <span className="font-mono text-red-600">-{fmt(expenses)}</span>
              </div>
              <div className="border-t pt-2 flex justify-between font-semibold">
                <span>Net Savings</span>
                <span className={`font-mono ${net >= 0 ? "text-green-600" : "text-red-600"}`}>
                  {net >= 0 ? "+" : "-"}{fmt(Math.abs(net))}
                </span>
              </div>
            </div>
            <div className="rounded-lg bg-muted/50 border px-3 py-2.5 text-xs text-muted-foreground space-y-1.5">
              <p>
                <strong>Net Savings = Income − Expenses</strong>
              </p>
              <p>
                Investments ({fmt(investments)}) are shown separately because they grow your net worth
                — the money isn&apos;t lost, just moved to investment accounts.
              </p>
              <p>
                {net >= 0
                  ? "You earned more than you spent this month — nice!"
                  : `You overspent your income by ${fmt(Math.abs(net))} this month. The gap was likely covered by savings or credit.`}
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Transaction drill-down dialog */}
      <Dialog open={!!drillDown} onOpenChange={() => setDialog(null)}>
        <DialogContent className="max-w-lg max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>{drillDown?.label} Breakdown</DialogTitle>
          </DialogHeader>

          {drillLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : drillDown?.transactions.length === 0 ? (
            <p className="text-muted-foreground text-sm text-center py-8">
              No transactions found for this month.
            </p>
          ) : (
            <div className="overflow-auto flex-1">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[90px]">Date</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead className="w-[130px]">Category</TableHead>
                    <TableHead className="w-[90px] text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {drillDown?.transactions.map((txn) => (
                    <TableRow key={txn.id}>
                      <TableCell className="text-sm">{txn.date}</TableCell>
                      <TableCell className="text-sm font-medium">{txn.description}</TableCell>
                      <TableCell>
                        <Select
                          value={txn.category_id}
                          onValueChange={(val) => handleCategoryEdit(txn.id, val)}
                        >
                          <SelectTrigger className="h-7 text-xs w-[120px]">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {categories.map((cat) => (
                              <SelectItem key={cat.id} value={cat.id} className="text-xs">
                                {cat.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell
                        className={`text-right text-sm font-mono ${
                          drillDown.type === "income"
                            ? "text-green-600"
                            : drillDown.type === "investments"
                            ? "text-emerald-600"
                            : "text-red-600"
                        }`}
                      >
                        {drillDown.type === "income" ? "+" : drillDown.type === "investments" ? "" : "-"}${txn.amount.toFixed(2)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {drillDown?.transactions && drillDown.transactions.length > 0 && (
                <div className="flex justify-between items-center border-t px-4 py-3 text-sm">
                  <span className="text-muted-foreground">
                    {drillDown.transactions.length} transaction{drillDown.transactions.length !== 1 ? "s" : ""}
                  </span>
                  <span className="font-semibold">
                    Total: {fmt(drillDown.transactions.reduce((s, t) => s + t.amount, 0))}
                  </span>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
