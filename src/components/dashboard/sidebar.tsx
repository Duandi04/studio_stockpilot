
"use client";

import { Link, usePathname } from "@/navigation";
import {
  Sidebar,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem
} from "@/components/ui/sidebar";
import {
  LayoutDashboard,
  Boxes,
  ArrowRightLeft,
  Users,
  LineChart,
  Warehouse,
  Activity,
  User as UserIcon,
  Bell,
  ArrowDownToLine,
  ArrowUpFromLine,
} from "lucide-react";
import type { User } from '@/lib/types';
import { useSidebar } from '@/components/ui/sidebar';
import { useTranslations } from 'next-intl';


export function AppSidebar({ currentUser }: { currentUser: User | null }) {
  const t = useTranslations('Sidebar');
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();
  
  type RoleAccess = {
    [key in User['role']]: string[];
  };

  const roleAccess: RoleAccess = {
    'Admin': ['/', '/products', '/stock-management', '/notifications', '/users'],
    'Owner': ['/', '/products', '/stock-management', '/notifications', '/users', '/forecasting', '/analysis'],
    'Stock Manager': ['/', '/products', '/stock-management', '/notifications']
  };
  
  const menuItems = [
    { href: "/", label: t("dashboard"), icon: LayoutDashboard },
    { href: "/products", label: t("products"), icon: Boxes },
    { 
      href: "/stock-management", 
      label: t("stock_movements"), 
      icon: ArrowRightLeft,
      subItems: [
        { href: "/stock-management/incoming", label: t("incoming"), icon: ArrowDownToLine },
        { href: "/stock-management/outgoing", label: t("outgoing"), icon: ArrowUpFromLine },
      ]
    },
    { href: "/notifications", label: t("notifications"), icon: Bell },
    { href: "/users", label: t("user_management"), icon: Users },
    { href: "/forecasting", label: t("forecasting"), icon: LineChart },
    { href: "/analysis", label: t("analysis"), icon: Activity },
  ];

  const bottomMenuItems = [
      { href: "/profile", label: "Profile", icon: UserIcon, hidden: true },
  ]

  const userRole = currentUser?.role || 'Stock Manager';
  const accessiblePaths = roleAccess[userRole] || [];

  const handleLinkClick = () => {
    setOpenMobile(false);
  }

  return (
    <Sidebar>
      <SidebarHeader>
        <div className="flex items-center gap-2">
          <Warehouse className="w-6 h-6 text-primary" />
          <h1 className="font-semibold text-lg text-sidebar-foreground font-headline">StockPilot</h1>
        </div>
      </SidebarHeader>
      <SidebarMenu className="flex-1">
        {menuItems.map((item) => {
            if (!accessiblePaths.includes(item.href)) {
                return null;
            }

            if (item.subItems) {
                const isSubActive = item.subItems.some(sub => pathname.startsWith(sub.href));
                return (
                    <SidebarMenuItem key={item.href}>
                         <SidebarMenuButton
                            isActive={pathname.startsWith(item.href)}
                            isCollapsible
                            tooltip={item.label}
                            >
                            <item.icon />
                            <span>{item.label}</span>
                        </SidebarMenuButton>
                        <SidebarMenuSub>
                            {item.subItems.map(subItem => (
                                <SidebarMenuSubItem key={subItem.href}>
                                    <SidebarMenuSubButton asChild isActive={pathname === subItem.href} onClick={handleLinkClick}>
                                        <Link href={subItem.href}>
                                            <subItem.icon />
                                            <span>{subItem.label}</span>
                                        </Link>
                                    </SidebarMenuSubButton>
                                </SidebarMenuSubItem>
                            ))}
                        </SidebarMenuSub>
                    </SidebarMenuItem>
                )
            }

          return (
            <SidebarMenuItem key={item.href}>
                <SidebarMenuButton
                asChild
                isActive={pathname === item.href}
                tooltip={item.label}
                onClick={handleLinkClick}
                >
                <Link href={item.href}>
                    <item.icon />
                    <span>{item.label}</span>
                </Link>
                </SidebarMenuButton>
            </SidebarMenuItem>
          )
        })}
        {bottomMenuItems.map((item) => (
            !item.hidden && <SidebarMenuItem key={item.href} className="mt-auto">
                <SidebarMenuButton
                asChild
                isActive={pathname.startsWith(item.href)}
                tooltip={item.label}
                onClick={handleLinkClick}
                >
                <Link href={item.href}>
                    <item.icon />
                    <span>{item.label}</span>
                </Link>
                </SidebarMenuButton>
            </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </Sidebar>
  );
}
