"use client";

import { useState } from "react";
import { UploadFlow } from "@/components/upload/upload-flow";
import { UploadTracker } from "@/components/upload/upload-tracker";
import { StatementHistory } from "@/components/upload/statement-history";

export default function UploadPage() {
  const [refreshKey, setRefreshKey] = useState(0);

  function refresh() {
    setRefreshKey((k) => k + 1);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Upload Statement</h1>
        <p className="text-muted-foreground mt-1">
          Upload a screenshot of your bank or credit card statement and let AI
          extract your transactions.
        </p>
      </div>
      <UploadTracker refreshKey={refreshKey} />
      <UploadFlow onComplete={refresh} />
      <StatementHistory refreshKey={refreshKey} onChanged={refresh} />
    </div>
  );
}
