export type AccountType = "checking" | "savings" | "credit";

export interface Account {
  id: string;
  user_id: string;
  name: string;
  type: AccountType;
  created_at: string;
}

export interface Category {
  id: string;
  user_id: string;
  name: string;
  icon: string;
  color: string;
  is_default: boolean;
  created_at: string;
}

export interface Statement {
  id: string;
  user_id: string;
  account_id: string;
  image_url: string;
  month: number;
  year: number;
  status: "processing" | "completed" | "failed";
  created_at: string;
}

export type TransactionType = "income" | "expense";

export interface Transaction {
  id: string;
  user_id: string;
  statement_id: string | null;
  account_id: string;
  category_id: string;
  date: string;
  description: string;
  amount: number;
  type: TransactionType;
  is_confirmed: boolean;
  created_at: string;
  category?: Category;
  account?: Account;
}

export interface CategoryRule {
  id: string;
  user_id: string;
  match_pattern: string;
  category_id: string;
  created_at: string;
  category?: Category;
}

export interface Budget {
  id: string;
  user_id: string;
  category_id: string;
  monthly_limit: number;
  created_at: string;
  category?: Category;
}

export interface ParsedTransaction {
  date: string;
  description: string;
  amount: number;
  type: TransactionType;
  suggested_category: string;
}
