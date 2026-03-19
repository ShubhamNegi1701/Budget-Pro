import { BudgetList } from "@/components/budgets/budget-list";

export default function BudgetsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Budgets</h1>
        <p className="text-muted-foreground mt-1">
          Set and track your monthly spending limits by category.
        </p>
      </div>
      <BudgetList />
    </div>
  );
}
