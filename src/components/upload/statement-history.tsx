"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getStatements, updateStatementMonth, deleteStatement, cleanupStaleStatements } from "@/actions/statements";
import { Loader2, Pencil, Trash2, Check, X } from "lucide-react";
import { toast } from "sonner";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

interface StatementRow {
  id: string;
  account_id: string;
  account_name: string;
  month: number;
  year: number;
  status: string;
  created_at: string;
  transaction_count: number;
}

export function StatementHistory({
  refreshKey,
  onChanged,
}: {
  refreshKey?: number;
  onChanged?: () => void;
}) {
  const [loading, setLoading] = useState(true);
  const [statements, setStatements] = useState<StatementRow[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editMonth, setEditMonth] = useState("1");
  const [editYear, setEditYear] = useState("2026");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setLoading(true);
    getStatements()
      .then(setStatements)
      .finally(() => setLoading(false));
  }, [refreshKey]);

  function startEdit(stmt: StatementRow) {
    setEditingId(stmt.id);
    setEditMonth(String(stmt.month));
    setEditYear(String(stmt.year));
  }

  function cancelEdit() {
    setEditingId(null);
  }

  async function saveEdit(id: string) {
    setSaving(true);
    try {
      await updateStatementMonth(id, Number(editMonth), Number(editYear));
      setStatements((prev) =>
        prev.map((s) =>
          s.id === id ? { ...s, month: Number(editMonth), year: Number(editYear) } : s
        )
      );
      setEditingId(null);
      toast.success("Statement month updated");
      onChanged?.();
    } catch {
      toast.error("Failed to update");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      await deleteStatement(id);
      setStatements((prev) => prev.filter((s) => s.id !== id));
      toast.success("Statement deleted");
      onChanged?.();
    } catch {
      toast.error("Failed to delete statement");
    }
  }

  const staleCount = statements.filter((s) => s.status === "processing" || s.status === "failed").length;

  async function handleCleanup() {
    try {
      const count = await cleanupStaleStatements();
      setStatements((prev) => prev.filter((s) => s.status === "completed"));
      toast.success(`Removed ${count} stale statement${count !== 1 ? "s" : ""}`);
      onChanged?.();
    } catch {
      toast.error("Failed to clean up");
    }
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  if (statements.length === 0) {
    return null;
  }

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 5 }, (_, i) => String(currentYear - i));

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg">Uploaded Statements</CardTitle>
            <p className="text-xs text-muted-foreground mt-1">
              Edit the labeled month if you tagged a statement incorrectly
            </p>
          </div>
          {staleCount > 0 && (
            <Button variant="outline" size="sm" onClick={handleCleanup}>
              <Trash2 className="h-3.5 w-3.5 mr-1.5" />
              Clean up {staleCount} stale
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="rounded-lg border overflow-auto max-h-[400px]">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Account</TableHead>
                <TableHead>Labeled Month</TableHead>
                <TableHead className="text-center">Transactions</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-center">Uploaded</TableHead>
                <TableHead className="w-[100px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {statements.map((stmt) => (
                <TableRow key={stmt.id}>
                  <TableCell className="font-medium">{stmt.account_name}</TableCell>
                  <TableCell>
                    {editingId === stmt.id ? (
                      <div className="flex items-center gap-1.5">
                        <Select value={editMonth} onValueChange={setEditMonth}>
                          <SelectTrigger className="h-7 text-xs w-[110px]">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {MONTH_NAMES.map((m, i) => (
                              <SelectItem key={i} value={String(i + 1)} className="text-xs">
                                {m}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Select value={editYear} onValueChange={setEditYear}>
                          <SelectTrigger className="h-7 text-xs w-[75px]">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {years.map((y) => (
                              <SelectItem key={y} value={y} className="text-xs">
                                {y}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7"
                          onClick={() => saveEdit(stmt.id)}
                          disabled={saving}
                        >
                          {saving ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Check className="h-3.5 w-3.5 text-green-600" />
                          )}
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7"
                          onClick={cancelEdit}
                        >
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    ) : (
                      <span className="text-sm">
                        {MONTH_NAMES[stmt.month - 1]} {stmt.year}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-center text-sm">
                    {stmt.transaction_count}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={stmt.status === "completed" ? "default" : "secondary"}
                      className="text-xs"
                    >
                      {stmt.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-center text-xs text-muted-foreground">
                    {new Date(stmt.created_at).toLocaleDateString()}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1 justify-end">
                      {editingId !== stmt.id && (
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7"
                          onClick={() => startEdit(stmt)}
                          title="Edit month label"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                      )}
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7 text-destructive hover:text-destructive"
                            title="Delete statement"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete statement?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This will delete the statement record. The {stmt.transaction_count} transactions
                              linked to it will remain but lose their statement reference.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDelete(stmt.id)}>
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
