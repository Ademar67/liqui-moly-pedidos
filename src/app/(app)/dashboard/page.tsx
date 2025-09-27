"use client";


import Link from 'next/link';
import React from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Users,
  ShoppingCart,
  Package,
  FileText,
  ArrowRight,
  Droplets,
  Wrench,
  FlaskConical,
} from "lucide-react";

const navItems = [
  {
    title: "Clientes",
    description: "Gestiona la información de tus clientes.",
    icon: Users,
    href: "/clientes",
    color: "bg-blue-100 text-blue-600",
  },
  {
    title: "Pedidos",
    description: "Gestiona los pedidos de tus clientes.",
    icon: ShoppingCart,
    href: "/pedidos",
    color: "bg-green-100 text-green-600",
  },
  {
    title: "Productos",
    description: "Administra tu catálogo de productos.",
    icon: Package,
    href: "/catalogo",
    color: "bg-yellow-100 text-yellow-600",
  },
  {
    title: "Aceites",
    description: "Explora los diferentes tipos de aceites.",
    icon: Droplets,
    href: "/aceites",
    color: "bg-red-100 text-red-600",
  },
  {
    title: "Tratamientos",
    description: "Administra los tratamientos para vehículos.",
    icon: FlaskConical,
    href: "/tratamientos",
    color: "bg-purple-100 text-purple-600",
  },
  {
    title: "Fichas Técnicas",
    description: "Consulta y organiza las fichas de productos.",
    icon: FileText,
    href: "/fichas-tecnicas",
    color: "bg-cyan-100 text-cyan-600",
  },
  {
    title: "Lista de Precios",
    description: "Consulta y gestiona los precios.",
    icon: FileText,
    href: "/lista-de-precios",
    color: "bg-indigo-100 text-indigo-600",
  },
  {
    title: "Mantenimiento",
    description: "Organiza el calendario de mantenimiento.",
    icon: Wrench,
    href: "/calendario",
    color: "bg-pink-100 text-pink-600",
  },
];

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {navItems.map((item) => (
          <Link key={item.title} href={item.href} className="flex">
            <Card className="hover:shadow-lg transition-shadow duration-300 flex flex-col w-full">
              <CardHeader className="flex flex-row items-center gap-4 space-y-0 pb-2">
                <div className={`rounded-lg p-3 ${item.color}`}>
                  <item.icon className="h-6 w-6" />
                </div>
                <CardTitle className="text-xl font-bold">
                  {item.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="flex-grow">
                <p className="text-sm text-muted-foreground">
                  {item.description}
                </p>
              </CardContent>
              <div className="p-6 pt-0 mt-auto">
                <div className="text-sm font-medium text-primary hover:underline flex items-center">
                  Ir a la sección <ArrowRight className="ml-2 h-4 w-4" />
                </div>
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
