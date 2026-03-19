"use client";

import { useState, useEffect, useCallback } from "react";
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
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { TransactionFilters, type Filters } from "./transaction-filters";
import {
  getTransactions,
  updateTransactionCategory,
  bulkUpdateCategory,
  deleteTransactions,
} from "@/actions/transactions";
import { getAccounts } from "@/actions/accounts";
import { ensureDefaultCategories, createCategoryRule } from "@/actions/categories";
import { toast } from "sonner";
import { Trash2, Tag, Loader2 } from "lucide-react";
import type { Transaction, Category, Account } from "@/types";

export function TransactionTable() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [filters, setFilters] = useState<Filters>({
    search: "",
    categoryId: "",
    accountId: "",
    type: "",
  });
  const [bulkCategoryOpen, setBulkCategoryOpen] = useState(false);
  const [rulePrompt, setRulePrompt] = useState<{
    description: string;
    categoryId: string;
  } | null>(null);

  const load = useCallback(async () => {
    try {
      const [txns, cats, accts] = await Promise.all([
        getTransactions({
          search: filters.search || undefined,
          categoryId: filters.categoryId || undefined,
          accountId: filters.accountId || undefined,
          type: filters.type || undefined,
        }),
        ensureDefaultCategories(),
        getAccounts(),
      ]);
      setTransactions(txns);
      setCategories(cats);
      setAccounts(accts);
    } catch {
      toast.error("Failed to load transactions");
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    const debounce = setTimeout(() => load(), 300);
    return () => clearTimeout(debounce);
  }, [load]);

  async function handleCategoryChange(txnId: string, categoryId: string, description: string) {
    try {
      await updateTransactionCategory(txnId, categoryId);
      setRulePrompt({ description, categoryId });
      load();
    } catch {
      toast.error("Failed to update category");
    }
  }

  async function handleBulkCategory(categoryId: string) {
    try {
      await bulkUpdateCategory(Array.from(selected), categoryId);
      toast.success(`${selected.size} transactions recategorized`);
      setSelected(new Set());
      setBulkCategoryOpen(false);
      load();
    } catch {
      toast.error("Failed to update categories");
    }
  }

  async function handleDelete() {
    try {
      await deleteTransactions(Array.from(selected));
      toast.success(`${selected.size} transactions deleted`);
      setSelected(new Set());
      load();
    } catch {
      toast.error("Failed to delete transactions");
    }
  }

  async function handleCreateRule() {
    if (!rulePrompt) return;
    try {
      await createCategoryRule(rulePrompt.description, rulePrompt.categoryId);
      toast.success("Rule created! Similar transactions will auto-categorize.");
    } catch {
      toast.error("Failed to create rule");
    }
    setRulePrompt(null);
  }

  function toggleAll() {
    if (selected.size === transactions.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(transactions.map((t) => t.id)));
    }
  }

  function toggleOne(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <TransactionFilters
        filters={filters}
        onChange={setFilters}
        categories={categories}
        accounts={accounts}
      />

      {selected.size > 0 && (
        <div className="flex items-center gap-3 rounded-lg border bg-muted/50 p-3">
          <span className="text-sm font-medium">
            {selected.size} selected
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setBulkCategoryOpen(true)}
          >
            <Tag className="h-4 w-4 mr-1" />
            Recategorize
          </Button>
          <Button variant="outline" size="sm" onClick={handleDelete}>
            <Trash2 className="h-4 w-4 mr-1" />
            Delete
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSelected(new Set())}
          >
            Clear
          </Button>
        </div>
      )}

      {transactions.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <p className="text-muted-foreground text-lg">No transactions found</p>
          <p className="text-muted-foreground text-sm mt-1">
            Upload a statement to get started.
          </p>
        </div>
      ) : (
        <div className="rounded-lg border overflow-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[40px]">
                  <Checkbox
                    checked={selected.size === transactions.length && transactions.length > 0}
                    onCheckedChange={toggleAll}
                  />
                </TableHead>
                <TableHead className="w-[100px]">Date</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="w-[120px]">Account</TableHead>
                <TableHead className="w-[100px] text-right">Amount</TableHead>
                <TableHead className="w-[80px]">Type</TableHead>
                <TableHead className="w-[180px]">Category</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transactions.map((txn) => (
                <TableRow key={txn.id}>
                  <TableCell>
                    <Checkbox
                      checked={selected.has(txn.id)}
                      onCheckedChange={() => toggleOne(txn.id)}
                    />
                  </TableCell>
                  <TableCell className="text-sm">{txn.date}</TableCell>
                  <TableCell className="text-sm font-medium">
                    {txn.description}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {txn.account?.name ?? "—"}
                  </TableCell>
                  <TableCell
                    className={`text-right text-sm font-mono ${
                      txn.type === "income"
                        ? "text-green-600"
                        : "text-red-600"
                    }`}
                  >
                    {txn.type === "income" ? "+" : "-"}$
                    {txn.amount.toFixed(2)}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        txn.type === "income" ? "default" : "destructive"
                      }
                      className="text-xs"
                    >
                      {txn.type}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Select
                      value={txn.category_id}
                      onValueChange={(v) =>
                        handleCategoryChange(txn.id, v, txn.description)
                      }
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
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Bulk recategorize dialog */}
      <Dialog open={bulkCategoryOpen} onOpenChange={setBulkCategoryOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Recategorize {selected.size} Transactions</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Choose a new category for all selected transactions.
            </p>
            <div className="grid grid-cols-2 gap-2">
              {categories.map((cat) => (
                <Button
                  key={cat.id}
                  variant="outline"
                  className="justify-start"
                  onClick={() => handleBulkCategory(cat.id)}
                >
                  <div
                    className="h-3 w-3 rounded-full mr-2"
                    style={{ backgroundColor: cat.color }}
                  />
                  {cat.name}
                </Button>
              ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Rule creation prompt */}
      <Dialog open={!!rulePrompt} onOpenChange={() => setRulePrompt(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Auto-Categorization Rule?</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Always categorize transactions matching{" "}
              <strong>&quot;{rulePrompt?.description}&quot;</strong> as{" "}
              <strong>
                {categories.find((c) => c.id === rulePrompt?.categoryId)?.name}
              </strong>
              ?
            </p>
            <div className="flex gap-3">
              <Button onClick={handleCreateRule}>Yes, Create Rule</Button>
              <Button variant="outline" onClick={() => setRulePrompt(null)}>
                No, Just This Once
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
