"use client";

import { useState } from "react";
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
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { createTransactions } from "@/actions/transactions";
import { createCategoryRule } from "@/actions/categories";
import { updateStatementStatus } from "@/actions/statements";
import { AlertTriangle, Check, Loader2 } from "lucide-react";
import type { ParsedTransaction, Category } from "@/types";

export function ReviewTable({
  parsed,
  categories,
  accountId,
  statementId,
  duplicateIndices,
  onDone,
}: {
  parsed: ParsedTransaction[];
  categories: Category[];
  accountId: string;
  statementId: string;
  duplicateIndices?: Set<number>;
  onDone: () => void;
}) {
  const [transactions, setTransactions] = useState(
    parsed.map((t, i) => ({
      ...t,
      _key: i,
      _categoryId:
        categories.find(
          (c) => c.name.toLowerCase() === t.suggested_category.toLowerCase()
        )?.id ?? categories[0]?.id ?? "",
      _createRule: false,
      _skip: duplicateIndices?.has(i) ?? false,
      _isDuplicate: duplicateIndices?.has(i) ?? false,
    }))
  );
  const [saving, setSaving] = useState(false);
  const dupCount = transactions.filter((t) => t._isDuplicate).length;

  function updateCategory(index: number, categoryId: string) {
    setTransactions((prev) =>
      prev.map((t, i) => (i === index ? { ...t, _categoryId: categoryId } : t))
    );
  }

  function toggleSkip(index: number) {
    setTransactions((prev) =>
      prev.map((t, i) =>
        i === index ? { ...t, _skip: !t._skip } : t
      )
    );
  }

  function toggleRule(index: number) {
    setTransactions((prev) =>
      prev.map((t, i) =>
        i === index ? { ...t, _createRule: !t._createRule } : t
      )
    );
  }

  async function handleConfirm() {
    setSaving(true);
    try {
      const included = transactions.filter((t) => !t._skip);
      if (included.length === 0) {
        toast.info("No transactions to save (all skipped).");
        await updateStatementStatus(statementId, "completed");
        onDone();
        return;
      }

      const rows = included.map((t) => ({
        statement_id: statementId,
        account_id: accountId,
        category_id: t._categoryId,
        date: t.date,
        description: t.description,
        amount: t.amount,
        type: t.type,
        is_confirmed: true,
      }));

      await createTransactions(rows);

      const rulePromises = included
        .filter((t) => t._createRule)
        .map((t) => createCategoryRule(t.description, t._categoryId));
      await Promise.all(rulePromises);

      const skipped = transactions.length - included.length;
      await updateStatementStatus(statementId, "completed");
      toast.success(
        `${included.length} transactions saved!${skipped > 0 ? ` ${skipped} duplicate(s) skipped.` : ""}`
      );
      onDone();
    } catch {
      toast.error("Failed to save transactions");
    } finally {
      setSaving(false);
    }
  }

  const included = transactions.filter((t) => !t._skip);
  const totalIncome = included
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + t.amount, 0);
  const totalExpenses = included
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + t.amount, 0);

  const months = new Set(transactions.map((t) => t.date.substring(0, 7)));
  const spansMultipleMonths = months.size > 1;

  return (
    <div className="space-y-4">
      {dupCount > 0 && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-sm text-amber-800">
          <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
          <div>
            <strong>{dupCount} potential duplicate{dupCount !== 1 ? "s" : ""} detected</strong> — these
            transactions already exist for this account. They&apos;re pre-checked to skip, but
            you can uncheck &quot;Skip&quot; if you want to include them anyway.
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <Badge variant="secondary" className="text-sm px-3 py-1">
          {included.length} of {transactions.length} transactions to save
        </Badge>
        <Badge className="bg-green-100 text-green-800 text-sm px-3 py-1">
          Income: ${totalIncome.toFixed(2)}
        </Badge>
        <Badge className="bg-red-100 text-red-800 text-sm px-3 py-1">
          Expenses: ${totalExpenses.toFixed(2)}
        </Badge>
      </div>

      {spansMultipleMonths && (
        <p className="text-sm text-muted-foreground rounded-lg bg-muted/50 border px-3 py-2">
          This statement spans multiple months ({Array.from(months).sort().join(", ")}). Each
          transaction will be assigned to its actual date, so they&apos;ll appear in the
          correct month on your dashboard.
        </p>
      )}

      <div className="rounded-lg border overflow-auto max-h-[500px]">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[50px] text-center">Skip</TableHead>
              <TableHead className="w-[100px]">Date</TableHead>
              <TableHead>Description</TableHead>
              <TableHead className="w-[100px] text-right">Amount</TableHead>
              <TableHead className="w-[80px]">Type</TableHead>
              <TableHead className="w-[180px]">Category</TableHead>
              <TableHead className="w-[60px] text-center">Rule</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {transactions.map((txn, index) => (
              <TableRow
                key={txn._key}
                className={txn._skip ? "opacity-50" : txn._isDuplicate ? "bg-amber-50/50" : ""}
              >
                <TableCell className="text-center">
                  <Checkbox
                    checked={txn._skip}
                    onCheckedChange={() => toggleSkip(index)}
                    title={txn._isDuplicate ? "Duplicate detected — skip this transaction" : "Skip this transaction"}
                  />
                </TableCell>
                <TableCell className="text-sm">
                  {txn.date}
                  {txn._isDuplicate && (
                    <AlertTriangle className="inline ml-1 h-3 w-3 text-amber-500" />
                  )}
                </TableCell>
                <TableCell className="text-sm font-medium">
                  {txn.description}
                </TableCell>
                <TableCell className="text-right text-sm font-mono">
                  ${txn.amount.toFixed(2)}
                </TableCell>
                <TableCell>
                  <Badge
                    variant={txn.type === "income" ? "default" : "destructive"}
                    className="text-xs"
                  >
                    {txn.type}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Select
                    value={txn._categoryId}
                    onValueChange={(v) => updateCategory(index, v)}
                    disabled={txn._skip}
                  >
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id}>
                          <div className="flex items-center gap-2">
                            <div
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: cat.color }}
                            />
                            {cat.name}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell className="text-center">
                  <Checkbox
                    checked={txn._createRule}
                    onCheckedChange={() => toggleRule(index)}
                    disabled={txn._skip}
                    title="Always categorize this merchant this way"
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <p className="text-xs text-muted-foreground">
        Check the &quot;Rule&quot; column to auto-categorize similar transactions
        in the future.
      </p>

      <Button onClick={handleConfirm} disabled={saving} size="lg" className="w-full">
        {saving ? (
          <>
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            Saving...
          </>
        ) : (
          <>
            <Check className="h-4 w-4 mr-2" />
            Confirm {included.length} Transaction{included.length !== 1 ? "s" : ""}
            {transactions.length - included.length > 0 && (
              <span className="ml-1 text-xs opacity-70">
                ({transactions.length - included.length} skipped)
              </span>
            )}
          </>
        )}
      </Button>
    </div>
  );
}
