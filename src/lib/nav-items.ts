import type { LucideIcon } from "lucide-react";
import { KanbanSquare, Table2, LayoutDashboard, TrendingUp, Settings } from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  adminOnly?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/board", label: "Board", icon: KanbanSquare },
  { href: "/leads", label: "Leads", icon: Table2 },
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/projection", label: "Projection", icon: TrendingUp },
  { href: "/settings", label: "Settings", icon: Settings, adminOnly: true },
];
