"use client";

import { useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, FileImage, FileText, FileSpreadsheet } from "lucide-react";
import { cn } from "@/lib/utils";

const SPREADSHEET_TYPES = [
  "text/csv",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
];

function getFileIcon(file: File) {
  if (file.type === "application/pdf") return FileText;
  if (SPREADSHEET_TYPES.includes(file.type) || file.name.match(/\.(csv|xlsx?)$/i))
    return FileSpreadsheet;
  return FileImage;
}

export function StatementDropzone({
  onFileAccepted,
  file,
}: {
  onFileAccepted: (file: File) => void;
  file: File | null;
}) {
  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      if (acceptedFiles[0]) onFileAccepted(acceptedFiles[0]);
    },
    [onFileAccepted]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "image/*": [".png", ".jpg", ".jpeg", ".webp"],
      "application/pdf": [".pdf"],
      "text/csv": [".csv"],
      "application/vnd.ms-excel": [".xls"],
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
    },
    maxFiles: 1,
    maxSize: 20 * 1024 * 1024,
  });

  const Icon = file ? getFileIcon(file) : Upload;

  return (
    <div
      {...getRootProps()}
      className={cn(
        "flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 transition-colors",
        isDragActive
          ? "border-primary bg-primary/5"
          : "border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/50"
      )}
    >
      <input {...getInputProps()} />
      {file ? (
        <div className="flex flex-col items-center gap-2">
          <Icon className="h-10 w-10 text-primary" />
          <p className="text-sm font-medium">{file.name}</p>
          <p className="text-xs text-muted-foreground">
            Click or drag to replace
          </p>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2">
          <Upload className="h-10 w-10 text-muted-foreground" />
          <p className="text-sm font-medium">
            {isDragActive
              ? "Drop your statement here"
              : "Drag & drop your statement"}
          </p>
          <p className="text-xs text-muted-foreground">
            PNG, JPG, PDF, CSV, or XLSX up to 20MB
          </p>
        </div>
      )}
    </div>
  );
}
