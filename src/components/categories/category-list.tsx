"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ensureDefaultCategories,
  deleteCategory,
  getCategoryRules,
  deleteCategoryRule,
} from "@/actions/categories";
import { CategoryForm } from "./category-form";
import { toast } from "sonner";
import { Trash2, Tag, ArrowRight } from "lucide-react";
import type { Category, CategoryRule } from "@/types";

export function CategoryList() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [rules, setRules] = useState<CategoryRule[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    try {
      const [cats, rls] = await Promise.all([
        ensureDefaultCategories(),
        getCategoryRules(),
      ]);
      setCategories(cats);
      setRules(rls);
    } catch {
      toast.error("Failed to load categories");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleDeleteCategory(id: string) {
    try {
      await deleteCategory(id);
      toast.success("Category deleted");
      load();
    } catch {
      toast.error("Failed to delete category");
    }
  }

  async function handleDeleteRule(id: string) {
    try {
      await deleteCategoryRule(id);
      toast.success("Rule deleted");
      load();
    } catch {
      toast.error("Failed to delete rule");
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Card className="animate-pulse">
          <CardContent className="h-48 p-6" />
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap gap-3">
        {categories.map((cat) => (
          <div
            key={cat.id}
            className="flex items-center gap-2 rounded-lg border p-3"
          >
            <div
              className="h-4 w-4 rounded-full"
              style={{ backgroundColor: cat.color }}
            />
            <span className="text-sm font-medium">{cat.name}</span>
            {cat.is_default && (
              <Badge variant="secondary" className="text-xs">
                Default
              </Badge>
            )}
            <div className="flex items-center gap-0.5 ml-1">
              <CategoryForm category={cat} onSuccess={load} />
              {!cat.is_default && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => handleDeleteCategory(cat.id)}
                >
                  <Trash2 className="h-3.5 w-3.5 text-destructive" />
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Tag className="h-5 w-5" />
            Auto-Categorization Rules
          </CardTitle>
        </CardHeader>
        <CardContent>
          {rules.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              No rules yet. Rules are created when you recategorize a transaction
              and choose &quot;Always categorize like this.&quot;
            </p>
          ) : (
            <div className="space-y-2">
              {rules.map((rule) => (
                <div
                  key={rule.id}
                  className="flex items-center justify-between rounded-lg border p-3"
                >
                  <div className="flex items-center gap-3 text-sm">
                    <code className="rounded bg-muted px-2 py-0.5">
                      {rule.match_pattern}
                    </code>
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                    <div className="flex items-center gap-2">
                      {rule.category && (
                        <div
                          className="h-3 w-3 rounded-full"
                          style={{ backgroundColor: rule.category.color }}
                        />
                      )}
                      <span>{rule.category?.name ?? "Unknown"}</span>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    onClick={() => handleDeleteRule(rule.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
