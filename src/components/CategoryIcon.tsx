import React from "react";
import {
  Briefcase,
  Bus,
  Clapperboard,
  Coins,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Laptop,
  Receipt,
  RotateCcw,
  ShoppingBag,
  ShoppingCart,
  Tag,
  TrendingUp,
  Utensils,
} from "lucide-react";
import { TransactionType } from "../types/ledger";

interface CategoryIconProps {
  category: string;
  type: TransactionType;
  size?: "sm" | "md";
}

export const CategoryIcon: React.FC<CategoryIconProps> = ({
  category,
  type,
  size = "md",
}) => {
  const key = category.trim().toLowerCase();
  const iconClass = size === "sm" ? "w-4 h-4" : "w-[17px] h-[17px]";
  const boxClass = size === "sm" ? "w-8 h-8" : "w-9 h-9";

  let IconComponent = Tag;
  if (key.includes("food") || key.includes("dining") || key.includes("coffee")) {
    IconComponent = Utensils;
  } else if (key.includes("grocer")) {
    IconComponent = ShoppingCart;
  } else if (key.includes("shop")) {
    IconComponent = ShoppingBag;
  } else if (
    key.includes("transport") ||
    key.includes("travel") ||
    key.includes("commute")
  ) {
    IconComponent = Bus;
  } else if (key.includes("bill") || key.includes("util")) {
    IconComponent = Receipt;
  } else if (key.includes("hous") || key.includes("rent")) {
    IconComponent = Home;
  } else if (key.includes("health") || key.includes("med")) {
    IconComponent = HeartPulse;
  } else if (
    key.includes("edu") ||
    key.includes("tuition") ||
    key.includes("book")
  ) {
    IconComponent = GraduationCap;
  } else if (
    key.includes("entertain") ||
    key.includes("movie") ||
    key.includes("game")
  ) {
    IconComponent = Clapperboard;
  } else if (key.includes("salary") || key.includes("payroll")) {
    IconComponent = Briefcase;
  } else if (key.includes("freelance") || key.includes("contract")) {
    IconComponent = Laptop;
  } else if (key.includes("business")) {
    IconComponent = Coins;
  } else if (key.includes("invest") || key.includes("dividend")) {
    IconComponent = TrendingUp;
  } else if (key.includes("gift")) {
    IconComponent = Gift;
  } else if (key.includes("refund")) {
    IconComponent = RotateCcw;
  }

  const isIncome = type === "INCOME";

  return (
    <div
      className={`${boxClass} rounded-lg shrink-0 flex items-center justify-center border`}
      style={{
        backgroundColor: isIncome ? "var(--income-soft)" : "var(--surface-subtle)",
        borderColor: isIncome ? "var(--income-border)" : "var(--border-subtle)",
        color: isIncome ? "var(--income-fg)" : "var(--text-muted)",
      }}
      aria-hidden="true"
    >
      <IconComponent className={iconClass} strokeWidth={1.75} />
    </div>
  );
};
