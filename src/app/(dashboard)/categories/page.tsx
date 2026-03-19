"use client";

import { useState } from "react";
import { CategoryList } from "@/components/categories/category-list";
import { CategoryForm } from "@/components/categories/category-form";

export default function CategoriesPage() {
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Categories</h1>
          <p className="text-muted-foreground mt-1">
            Manage spending categories and auto-categorization rules.
          </p>
        </div>
        <CategoryForm onSuccess={() => setRefreshKey((k) => k + 1)} />
      </div>
      <CategoryList key={refreshKey} />
    </div>
  );
}
