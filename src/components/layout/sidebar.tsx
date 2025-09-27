
"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  ShoppingCart,
  Package,
  FileText,
  Droplets,
  FlaskConical,
  Wrench,
  Settings,
} from "lucide-react";

import {
  SidebarHeader,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
  SidebarSeparator,
} from "@/components/ui/sidebar";

const menuItems = [
  { href: "/dashboard", label: "Panel de Control", icon: LayoutDashboard },
  { href: "/clientes", label: "Clientes", icon: Users },
  { href: "/pedidos", label: "Pedidos", icon: ShoppingCart },
  { href: "/catalogo", label: "Productos", icon: Package },
  { href: "/aceites", label: "Aceites", icon: Droplets },
  { href: "/tratamientos", label: "Tratamientos", icon: FlaskConical },
  { href: "/fichas-tecnicas", label: "Fichas Técnicas", icon: FileText },
  { href: "/lista-de-precios", label: "Lista de Precios", icon: FileText },
  { href: "/calendario", label: "Mantenimiento", icon: Wrench },
];

export function AppSidebar() {
  const pathname = usePathname();

  return (
    <>
      <SidebarHeader>
        <div className="flex items-center gap-2.5 font-headline text-xl font-bold text-primary">
          <span className="group-data-[collapsible=icon]:hidden">Liqui Moly</span>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarMenu>
          {menuItems.map((item) => (
            <SidebarMenuItem key={item.href}>
              <SidebarMenuButton
                asChild
                isActive={
                  pathname.startsWith(item.href) &&
                  (item.href !== "/dashboard" || pathname === "/dashboard")
                }
                tooltip={{ children: item.label, side: "right" }}
              >
                <Link href={item.href}>
                  <item.icon />
                  <span>{item.label}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarContent>
      <SidebarSeparator />
      <SidebarFooter>
        <SidebarMenu>
           <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={pathname.startsWith('/ajustes')}
                tooltip={{ children: "Ajustes", side: "right" }}
              >
                <Link href="/ajustes">
                  <Settings />
                  <span>Ajustes</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </>
  );
}
