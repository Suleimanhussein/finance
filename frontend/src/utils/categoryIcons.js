import { createElement } from "react";
import {
  Briefcase,
  Car,
  Coffee,
  Dumbbell,
  Film,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Laptop,
  Plane,
  Receipt,
  ShoppingBag,
  Tag,
  TrendingUp,
  Utensils,
} from "lucide-react";

export const CATEGORY_ICONS = {
  Tag,
  Utensils,
  Car,
  ShoppingBag,
  Home,
  HeartPulse,
  GraduationCap,
  Film,
  Briefcase,
  TrendingUp,
  Plane,
  Coffee,
  Dumbbell,
  Laptop,
  Gift,
  Receipt,
};

export const CATEGORY_ICON_OPTIONS = Object.keys(CATEGORY_ICONS);

export function CategoryIcon({ name, className = "h-4 w-4", style }) {
  const Icon = CATEGORY_ICONS[name] || Tag;
  return createElement(Icon, { className, style });
}
