export const DEFAULT_CATEGORIES = [
  { name: "Groceries", icon: "ShoppingCart", color: "#22c55e" },
  { name: "Dining", icon: "UtensilsCrossed", color: "#f97316" },
  { name: "Transportation", icon: "Car", color: "#3b82f6" },
  { name: "Utilities", icon: "Zap", color: "#eab308" },
  { name: "Entertainment", icon: "Tv", color: "#a855f7" },
  { name: "Shopping", icon: "ShoppingBag", color: "#ec4899" },
  { name: "Healthcare", icon: "Heart", color: "#ef4444" },
  { name: "Insurance", icon: "Shield", color: "#6366f1" },
  { name: "Rent/Mortgage", icon: "Home", color: "#14b8a6" },
  { name: "Subscriptions", icon: "Repeat", color: "#8b5cf6" },
  { name: "Travel", icon: "Plane", color: "#06b6d4" },
  { name: "Education", icon: "GraduationCap", color: "#0ea5e9" },
  { name: "Personal Care", icon: "Sparkles", color: "#f43f5e" },
  { name: "Gifts", icon: "Gift", color: "#d946ef" },
  { name: "Donations", icon: "HeartHandshake", color: "#e879f9" },
  { name: "Fees & Charges", icon: "BadgeDollarSign", color: "#b91c1c" },
  { name: "Investments", icon: "TrendingUp", color: "#059669" },
  { name: "Income", icon: "DollarSign", color: "#10b981" },
  { name: "Transfer", icon: "ArrowLeftRight", color: "#64748b" },
  { name: "Other", icon: "MoreHorizontal", color: "#94a3b8" },
] as const;

export const CATEGORY_COLORS = DEFAULT_CATEGORIES.reduce(
  (acc, cat) => ({ ...acc, [cat.name]: cat.color }),
  {} as Record<string, string>
);
