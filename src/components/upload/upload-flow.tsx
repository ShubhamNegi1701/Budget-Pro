"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { StatementDropzone } from "./statement-dropzone";
import { ReviewTable } from "./review-table";
import { getAccounts } from "@/actions/accounts";
import { ensureDefaultCategories } from "@/actions/categories";
import { uploadStatement, parseStatement, updateStatementStatus } from "@/actions/statements";
import { checkDuplicates } from "@/actions/transactions";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import type { Account, Category, ParsedTransaction } from "@/types";

type Step = "upload" | "parsing" | "review" | "done";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function UploadFlow({ onComplete }: { onComplete?: () => void } = {}) {
  const [step, setStep] = useState<Step>("upload");
  const [file, setFile] = useState<File | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [accountId, setAccountId] = useState("");
  const [month, setMonth] = useState(String(new Date().getMonth() + 1));
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [statementId, setStatementId] = useState("");
  const [parsed, setParsed] = useState<ParsedTransaction[]>([]);
  const [duplicateIndices, setDuplicateIndices] = useState<Set<number>>(new Set());
  const [parseProgress, setParseProgress] = useState(0);
  const [parseStatus, setParseStatus] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const [accts, cats] = await Promise.all([
          getAccounts(),
          ensureDefaultCategories(),
        ]);
        setAccounts(accts);
        setCategories(cats);
        if (accts[0]) setAccountId(accts[0].id);
      } catch {
        toast.error("Failed to load data");
      }
    }
    load();
  }, []);

  async function handleUploadAndParse() {
    if (!file || !accountId) {
      toast.error("Please select a file and account");
      return;
    }

    setStep("parsing");
    setParseProgress(0);
    setParseStatus("Uploading statement...");

    let createdStatementId: string | null = null;

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("accountId", accountId);
      formData.append("month", month);
      formData.append("year", year);

      setParseProgress(15);
      const { statementId: sid, imageUrl, format, fileBase64, textContent } = await uploadStatement(formData);
      createdStatementId = sid;
      setStatementId(sid);

      setParseProgress(35);
      setParseStatus(
        textContent
          ? "Sending spreadsheet data to GPT-4o..."
          : "Sending to GPT-4o for analysis..."
      );

      const progressInterval = setInterval(() => {
        setParseProgress((prev) => {
          if (prev >= 90) return prev;
          return prev + Math.random() * 5;
        });
      }, 800);

      setParseProgress(50);
      setParseStatus("Extracting transactions...");

      const results = await parseStatement(imageUrl, format, fileBase64, textContent);

      clearInterval(progressInterval);
      setParseProgress(90);
      setParseStatus("Checking for duplicates...");

      const dupIndices = await checkDuplicates(
        accountId,
        results.map((r) => ({ date: r.date, description: r.description, amount: r.amount }))
      );
      setDuplicateIndices(new Set(dupIndices));

      setParseProgress(100);
      setParseStatus("Done!");

      await new Promise((r) => setTimeout(r, 300));

      setParsed(results);
      setStep("review");
    } catch (err) {
      if (createdStatementId) {
        await updateStatementStatus(createdStatementId, "failed").catch(() => {});
      }
      toast.error(err instanceof Error ? err.message : "Parsing failed");
      setStep("upload");
    }
  }

  function handleDone() {
    setStep("done");
    setFile(null);
    setParsed([]);
    setStatementId("");
    onComplete?.();
  }

  if (accounts.length === 0 && step === "upload") {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <p className="text-muted-foreground text-lg mb-2">No accounts found</p>
          <p className="text-muted-foreground text-sm">
            Please add a bank account or credit card first on the{" "}
            <a href="/accounts" className="text-primary underline">
              Accounts page
            </a>
            .
          </p>
        </CardContent>
      </Card>
    );
  }

  if (step === "done") {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100 mb-4">
            <span className="text-3xl">✓</span>
          </div>
          <p className="text-lg font-medium mb-2">Transactions saved!</p>
          <p className="text-muted-foreground text-sm mb-6">
            Your statement has been processed and all transactions are confirmed.
          </p>
          <div className="flex gap-3">
            <Button onClick={() => setStep("upload")}>Upload Another</Button>
            <Button variant="outline" asChild>
              <a href="/transactions">View Transactions</a>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (step === "parsing") {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-16">
          <Loader2 className="h-10 w-10 animate-spin text-primary mb-6" />
          <p className="text-lg font-medium mb-1">Analyzing your statement...</p>
          <p className="text-muted-foreground text-sm mb-6">{parseStatus}</p>
          <div className="w-full max-w-xs space-y-2">
            <Progress value={parseProgress} className="h-2" />
            <p className="text-xs text-muted-foreground text-center">
              {Math.round(parseProgress)}%
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (step === "review") {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Review Transactions</CardTitle>
        </CardHeader>
        <CardContent>
          <ReviewTable
            parsed={parsed}
            categories={categories}
            accountId={accountId}
            statementId={statementId}
            duplicateIndices={duplicateIndices}
            onDone={handleDone}
          />
        </CardContent>
      </Card>
    );
  }

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 5 }, (_, i) => String(currentYear - i));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Upload Statement</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <StatementDropzone onFileAccepted={setFile} file={file} />

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label>Account</Label>
            <Select value={accountId} onValueChange={setAccountId}>
              <SelectTrigger>
                <SelectValue placeholder="Select account" />
              </SelectTrigger>
              <SelectContent>
                {accounts.map((a) => (
                  <SelectItem key={a.id} value={a.id}>
                    {a.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Month</Label>
            <Select value={month} onValueChange={setMonth}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MONTHS.map((m, i) => (
                  <SelectItem key={i} value={String(i + 1)}>
                    {m}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Year</Label>
            <Select value={year} onValueChange={setYear}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {years.map((y) => (
                  <SelectItem key={y} value={y}>
                    {y}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <Button
          onClick={handleUploadAndParse}
          disabled={!file || !accountId}
          size="lg"
          className="w-full"
        >
          Upload & Parse Statement
        </Button>
      </CardContent>
    </Card>
  );
}
