"use client";

import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getAccounts, deleteAccount } from "@/actions/accounts";
import { AccountForm } from "./account-form";
import { toast } from "sonner";
import { Trash2, CreditCard, Landmark, PiggyBank } from "lucide-react";
import type { Account } from "@/types";

const typeIcons = {
  checking: Landmark,
  savings: PiggyBank,
  credit: CreditCard,
};

const typeLabels = {
  checking: "Checking",
  savings: "Savings",
  credit: "Credit Card",
};

export function AccountList() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    try {
      const data = await getAccounts();
      setAccounts(data);
    } catch {
      toast.error("Failed to load accounts");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleDelete(id: string) {
    try {
      await deleteAccount(id);
      toast.success("Account deleted");
      load();
    } catch {
      toast.error("Failed to delete account");
    }
  }

  if (loading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="h-24 p-6" />
          </Card>
        ))}
      </div>
    );
  }

  if (accounts.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <CreditCard className="h-12 w-12 text-muted-foreground mb-4" />
          <p className="text-muted-foreground text-lg">No accounts yet</p>
          <p className="text-muted-foreground text-sm mb-4">
            Add your bank accounts and credit cards to get started.
          </p>
          <AccountForm onSuccess={load} />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {accounts.map((account) => {
        const Icon = typeIcons[account.type];
        return (
          <Card key={account.id}>
            <CardContent className="flex items-center justify-between p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-medium">{account.name}</p>
                  <Badge variant="secondary" className="mt-1">
                    {typeLabels[account.type]}
                  </Badge>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <AccountForm account={account} onSuccess={load} />
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleDelete(account.id)}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
