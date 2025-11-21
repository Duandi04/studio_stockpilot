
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
  User as UserIcon,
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

const bottomMenuItems = [
    // We add profile here but hide it, so the Dropdown from the header is the main entry point
    { href: "/profile", label: "Profile", icon: UserIcon, adminOnly: false, hidden: true },
]

interface AppSidebarProps {
    currentUser: User | null;
}

export function AppSidebar({ currentUser }: AppSidebarProps) {
  const pathname = usePathname();
  const isCurrentUserAdmin = currentUser?.role === 'Admin';

  const visibleMenuItems = menuItems.filter(item => !item.adminOnly || isCurrentUserAdmin);
  const visibleBottomMenuItems = bottomMenuItems.filter(item => (!item.adminOnly || isCurrentUserAdmin) && !item.hidden);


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
        {visibleBottomMenuItems.map((item) => (
            <SidebarMenuItem key={item.href} className="mt-auto">
                <SidebarMenuButton
                asChild
                isActive={pathname.startsWith(item.href)}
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
