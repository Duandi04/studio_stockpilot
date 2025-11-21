
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Sidebar,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
} from "@/components/ui/sidebar";
import {
  LayoutDashboard,
  Boxes,
  ArrowRightLeft,
  Users,
  LineChart,
  Warehouse,
  Settings,
  HelpCircle,
  Activity,
} from "lucide-react";
import type { User } from '@/lib/types';


const menuItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard, adminOnly: false },
  { href: "/products", label: "Products", icon: Boxes, adminOnly: false },
  { href: "/stock-management", label: "Stock Movements", icon: ArrowRightLeft, adminOnly: true },
  { href: "/users", label: "User Management", icon: Users, adminOnly: true },
  { href: "/forecasting", label: "Forecasting", icon: LineChart, adminOnly: false },
  { href: "/analysis", label: "Analysis", icon: Activity, adminOnly: true },
];

interface AppSidebarProps {
    currentUser: User | null;
}

export function AppSidebar({ currentUser }: AppSidebarProps) {
  const pathname = usePathname();
  const isCurrentUserAdmin = currentUser?.role === 'Admin';

  const visibleMenuItems = menuItems.filter(item => !item.adminOnly || isCurrentUserAdmin);

  return (
    <Sidebar>
      <SidebarHeader>
        <div className="flex items-center gap-2">
          <Warehouse className="w-6 h-6 text-primary" />
          <h1 className="font-semibold text-lg text-foreground font-headline">StockPilot</h1>
        </div>
      </SidebarHeader>
      <SidebarMenu className="flex-1">
        {visibleMenuItems.map((item) => (
          <SidebarMenuItem key={item.href}>
             <SidebarMenuButton
              asChild
              isActive={pathname === item.href}
              tooltip={item.label}
            >
              <Link href={item.href}>
                <item.icon />
                <span>{item.label}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton tooltip="Help">
              <HelpCircle />
              <span>Help</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton tooltip="Settings">
              <Settings />
              <span>Settings</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
