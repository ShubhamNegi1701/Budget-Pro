"use client";

import { useState } from "react";
import { AccountList } from "@/components/accounts/account-list";
import { AccountForm } from "@/components/accounts/account-form";

export default function AccountsPage() {
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Accounts</h1>
          <p className="text-muted-foreground mt-1">
            Manage your bank accounts and credit cards.
          </p>
        </div>
        <AccountForm onSuccess={() => setRefreshKey((k) => k + 1)} />
      </div>
      <AccountList key={refreshKey} />
    </div>
  );
}
