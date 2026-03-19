"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getUploadCoverage } from "@/actions/statements";
import { CheckCircle2, Circle, Loader2 } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const MONTH_LABELS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

interface Coverage {
  account_id: string;
  account_name: string;
  month: number;
  year: number;
}

export function UploadTracker({ refreshKey }: { refreshKey?: number }) {
  const [loading, setLoading] = useState(true);
  const [coverage, setCoverage] = useState<Coverage[]>([]);

  useEffect(() => {
    getUploadCoverage()
      .then(setCoverage)
      .finally(() => setLoading(false));
  }, [refreshKey]);

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  if (coverage.length === 0) {
    return null;
  }

  const accounts = [...new Map(coverage.map((c) => [c.account_id, c.account_name])).entries()];
  const coverageSet = new Set(coverage.map((c) => `${c.account_id}-${c.year}-${c.month}`));

  const now = new Date();
  const months: { month: number; year: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({ month: d.getMonth() + 1, year: d.getFullYear() });
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-lg">Upload Coverage</CardTitle>
        <p className="text-xs text-muted-foreground">
          Which accounts have statements uploaded for recent months
        </p>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <TooltipProvider>
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className="text-left font-medium text-muted-foreground pr-4 pb-2">Account</th>
                  {months.map((m) => (
                    <th
                      key={`${m.year}-${m.month}`}
                      className="text-center font-medium text-muted-foreground px-2 pb-2 min-w-[50px]"
                    >
                      <div className="text-xs">{MONTH_LABELS[m.month - 1]}</div>
                      <div className="text-[10px] opacity-60">{m.year}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {accounts.map(([accountId, accountName]) => (
                  <tr key={accountId} className="border-t">
                    <td className="py-2 pr-4 font-medium whitespace-nowrap">{accountName}</td>
                    {months.map((m) => {
                      const uploaded = coverageSet.has(`${accountId}-${m.year}-${m.month}`);
                      return (
                        <td key={`${m.year}-${m.month}`} className="text-center py-2 px-2">
                          <Tooltip>
                            <TooltipTrigger asChild>
                              {uploaded ? (
                                <CheckCircle2 className="h-5 w-5 text-green-500 mx-auto" />
                              ) : (
                                <Circle className="h-5 w-5 text-muted-foreground/30 mx-auto" />
                              )}
                            </TooltipTrigger>
                            <TooltipContent>
                              {accountName} — {MONTH_LABELS[m.month - 1]} {m.year}:{" "}
                              {uploaded ? "Uploaded" : "Missing"}
                            </TooltipContent>
                          </Tooltip>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </TooltipProvider>
        </div>
      </CardContent>
    </Card>
  );
}
