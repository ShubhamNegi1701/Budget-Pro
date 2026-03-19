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
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
  Sector,
} from "recharts";
import { getTransactionsByCategoryAndMonth, updateTransactionCategory } from "@/actions/transactions";
import { getCategories } from "@/actions/categories";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

interface CategoryBreakdown {
  name: string;
  color: string;
  total: number;
}

interface DrillDownTxn {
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

export function SpendingPieChart({
  data,
  selectedMonth,
  onCategoryChange,
}: {
  data: CategoryBreakdown[];
  selectedMonth?: string;
  onCategoryChange?: () => void;
}) {
  const [activeIndex, setActiveIndex] = useState<number | undefined>(undefined);
  const [drillDown, setDrillDown] = useState<{
    category: string;
    color: string;
    transactions: DrillDownTxn[];
  } | null>(null);
  const [drillLoading, setDrillLoading] = useState(false);
  const [categories, setCategories] = useState<CategoryOption[]>([]);

  useEffect(() => {
    getCategories().then((cats) =>
      setCategories(cats.map((c) => ({ id: c.id, name: c.name })))
    );
  }, []);

  if (data.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Spending by Category</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-[300px]">
          <p className="text-muted-foreground">No spending data yet</p>
        </CardContent>
      </Card>
    );
  }

  async function handleClick(entry: CategoryBreakdown) {
    if (!selectedMonth) return;
    setDrillLoading(true);
    setDrillDown({ category: entry.name, color: entry.color, transactions: [] });
    try {
      const txns = await getTransactionsByCategoryAndMonth(entry.name, selectedMonth);
      setDrillDown({ category: entry.name, color: entry.color, transactions: txns });
    } catch {
      setDrillDown(null);
    } finally {
      setDrillLoading(false);
    }
  }

  async function handleCategoryEdit(txnId: string, newCategoryId: string) {
    try {
      await updateTransactionCategory(txnId, newCategoryId);
      const newCat = categories.find((c) => c.id === newCategoryId);
      setDrillDown((prev) => {
        if (!prev) return prev;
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

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const renderActiveShape = (props: any) => {
    const {
      cx, cy, innerRadius, outerRadius, startAngle, endAngle, fill,
    } = props;
    return (
      <g>
        <Sector
          cx={cx}
          cy={cy}
          innerRadius={innerRadius - 2}
          outerRadius={outerRadius + 6}
          startAngle={startAngle}
          endAngle={endAngle}
          fill={fill}
          className="cursor-pointer"
        />
      </g>
    );
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Spending by Category</CardTitle>
          <p className="text-xs text-muted-foreground">Click a slice to see transactions</p>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={2}
                dataKey="total"
                nameKey="name"
                activeIndex={activeIndex}
                activeShape={renderActiveShape}
                onMouseEnter={(_, index) => setActiveIndex(index)}
                onMouseLeave={() => setActiveIndex(undefined)}
                onClick={(_, index) => handleClick(data[index])}
                className="cursor-pointer"
              >
                {data.map((entry, index) => (
                  <Cell key={index} fill={entry.color} className="cursor-pointer" />
                ))}
              </Pie>
              <Tooltip
                formatter={(value: number) =>
                  `$${value.toLocaleString("en-US", { minimumFractionDigits: 2 })}`
                }
              />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Dialog open={!!drillDown} onOpenChange={() => setDrillDown(null)}>
        <DialogContent className="max-w-lg max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <div
                className="h-3.5 w-3.5 rounded-full"
                style={{ backgroundColor: drillDown?.color }}
              />
              {drillDown?.category}
            </DialogTitle>
          </DialogHeader>

          {drillLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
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
                      <TableCell className="text-right text-sm font-mono text-red-600">
                        -${txn.amount.toFixed(2)}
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
                    Total: ${drillDown.transactions.reduce((s, t) => s + t.amount, 0).toLocaleString("en-US", { minimumFractionDigits: 2 })}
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
