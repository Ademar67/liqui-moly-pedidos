"use client"

import { SidebarTrigger } from "@/components/ui/sidebar"
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  ShoppingCart,
  Package,
  FileText,
  Settings,
  Droplets,
  FlaskConical,
  Wrench,
} from "lucide-react";

const pageTitles: { [key: string]: { title: string, icon: React.ElementType } } = {
  "/dashboard": { title: "Panel de Control", icon: LayoutDashboard },
  "/clientes": { title: "Clientes", icon: Users },
  "/pedidos": { title: "Pedidos", icon: ShoppingCart },
  "/pedidos/nuevo": { title: "Nuevo Pedido", icon: ShoppingCart },
  "/catalogo": { title: "Catálogo de Artículos", icon: Package },
  "/aceites": { title: "Aceites", icon: Droplets },
  "/tratamientos": { title: "Tratamientos", icon: FlaskConical },
  "/fichas-tecnicas": { title: "Fichas Técnicas", icon: FileText },
  "/lista-de-precios": { title: "Lista de Precios", icon: FileText },
  "/calendario": { title: "Mantenimiento", icon: Wrench },
  "/ajustes": { title: "Ajustes", icon: Settings },
};


export function AppHeader() {
    const pathname = usePathname();
    const { title, icon: Icon } = pageTitles[pathname] || { title: "Liqui Moly", icon: null };
  return (
    <header className="sticky top-0 z-10 flex h-14 items-center gap-4 border-b bg-background/80 px-4 backdrop-blur-sm sm:px-6">
        <div className="block md:hidden">
            <SidebarTrigger />
        </div>
      <div className="flex items-center gap-2">
        {Icon && <Icon className="h-5 w-5 text-muted-foreground" />}
        <h1 className="font-semibold text-lg text-foreground">{title}</h1>
      </div>
    </header>
  )
}
