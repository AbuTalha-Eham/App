import {
  LayoutDashboard,
  Users,
  FileText,
  CalendarDays,
  Receipt,
  Sparkles,
  Images,
  Send,
  Settings,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export const PRIMARY_NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/customers", label: "Customers", icon: Users },
  { href: "/estimates", label: "Estimates", icon: FileText },
  { href: "/schedule", label: "Schedule", icon: CalendarDays },
  { href: "/invoices", label: "Invoices", icon: Receipt },
  { href: "/follow-ups", label: "Follow-Ups", icon: Send },
  { href: "/gallery", label: "Gallery", icon: Images },
  { href: "/assistant", label: "AI Assistant", icon: Sparkles },
];

export const SECONDARY_NAV: NavItem[] = [
  { href: "/settings", label: "Settings", icon: Settings },
];
