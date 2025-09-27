"use client";


import React, { useState, useEffect, useMemo } from "react";
import { MoreHorizontal, PlusCircle, User, Trash2 } from "lucide-react";
import Link from "next/link";
import {
  collection,
  onSnapshot,
  query,
  orderBy,
  limit,
  deleteDoc,
  doc,
} from "firebase/firestore";
import { db } from "@/lib/firebase";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import type { Customer } from "@/lib/types";
import { CustomerFormDialog } from "./customer-dialog";
import { addOrUpdateDoc, collectionName } from "@/lib/firestore";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

const COLLECTION_NAME = collectionName.customers;

const keyOf = (c: Customer, idx: number) => {
  const raw =
    (typeof c.id === "string" ? c.id.trim() : "") ||
    (c.email ? String(c.email).trim() : "");
  return raw !== "" ? raw : `fallback-${idx}`;
};

export default function ClientesPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [isDialogOpen, setDialogOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const { toast } = useToast();
  
  useEffect(() => {
    const q = query(
      collection(db, COLLECTION_NAME),
      orderBy("name", "asc"),
      limit(100)
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Customer, 'id'>) }));
        setCustomers(rows);
        setLoading(false);
      },
      (err) => {
        console.error("Error fetching customers:", err);
        setErrorMsg(err.message ?? "Error al cargar clientes.");
        setLoading(false);
      }
    );
    return () => unsub();
  }, []);

  const safeCustomers = useMemo(() => {
    const seen = new Set<string>();
    const out: Customer[] = [];
    (customers ?? []).forEach((c, idx) => {
      const k = keyOf(c, idx);
      if (!seen.has(k)) {
        seen.add(k);
        out.push(c);
      } else {
        console.warn("Cliente duplicado por key:", k, c);
      }
    });
    return out;
  }, [customers]);


  const handleAddCustomer = () => {
    setSelectedCustomer(null);
    setDialogOpen(true);
  };

  const handleEditCustomer = (customer: Customer) => {
    setSelectedCustomer(customer);
    setDialogOpen(true);
  };

  const handleDeleteCustomer = async (customerId: string) => {
    if (!customerId) {
        toast({ variant: "destructive", title: "Error", description: "ID de cliente inválido." });
        return;
    }
    try {
        const docRef = doc(db, COLLECTION_NAME, customerId);
        await deleteDoc(docRef);
        toast({
            title: "Cliente Eliminado",
            description: "El cliente ha sido eliminado correctamente.",
        });
    } catch (error) {
        console.error("Error deleting customer:", error);
        toast({
            variant: "destructive",
            title: "Error al eliminar",
            description: "No se pudo eliminar el cliente.",
        });
    }
  };


  const handleSaveCustomer = async (customer: Omit<Customer, 'id'>, id?: string) => {
    try {
        await addOrUpdateDoc<Customer>(COLLECTION_NAME, customer, id);
        // No need to manually update state, onSnapshot will do it
        toast({
            title: "Cliente Guardado",
            description: "El cliente se ha guardado correctamente.",
        });
    } catch (error) {
        console.error("Error saving customer:", error);
        toast({
            variant: "destructive",
            title: "Error al guardar",
            description: "No se pudo guardar el cliente.",
        });
    }
  };

  if (loading) {
    return (
        <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Clientes</CardTitle>
                  <CardDescription>
                    Administra la información de tus clientes.
                  </CardDescription>
                </div>
                <Skeleton className="h-10 w-36" />
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nombre</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead className="hidden md:table-cell">Teléfono</TableHead>
                    <TableHead>
                      <span className="sr-only">Acciones</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[...Array(5)].map((_, i) => (
                    <TableRow key={i}>
                        <TableCell>
                            <div className="flex items-center gap-3">
                                <Skeleton className="h-10 w-10 rounded-full" />
                                <Skeleton className="h-5 w-40" />
                            </div>
                        </TableCell>
                        <TableCell><Skeleton className="h-5 w-48" /></TableCell>
                        <TableCell className="hidden md:table-cell"><Skeleton className="h-5 w-24" /></TableCell>
                        <TableCell><Skeleton className="h-8 w-8" /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
        </Card>
    );
  }
  
  if (errorMsg) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Error en Clientes</CardTitle>
          <CardDescription className="text-red-600">{errorMsg}</CardDescription>
        </CardHeader>
         <CardContent>
            <p>Ocurrió un error al intentar cargar los clientes. Por favor, revisa la consola para más detalles y asegúrate de que la configuración de Firebase y las reglas de seguridad sean correctas.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Clientes</CardTitle>
              <CardDescription>
                Administra la información de tus clientes.
              </CardDescription>
            </div>
            <Button onClick={handleAddCustomer}>
              <PlusCircle className="mr-2 h-4 w-4" />
              Añadir Cliente
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {safeCustomers.length === 0 ? (
              <div className="text-center p-8 text-muted-foreground border-2 border-dashed rounded-lg">
                <p className="text-lg font-medium mb-2">No hay clientes registrados</p>
                <p className="text-muted-foreground mb-4">Empieza por añadir uno nuevo para empezar a gestionar tus clientes.</p>
                <Button onClick={handleAddCustomer}>
                  <PlusCircle className="mr-2 h-4 w-4" />
                  Añadir Cliente
                </Button>
              </div>
          ) : (
            <Table>
                <TableHeader>
                <TableRow>
                    <TableHead>Nombre</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead className="hidden md:table-cell">Teléfono</TableHead>
                    <TableHead>
                    <span className="sr-only">Acciones</span>
                    </TableHead>
                </TableRow>
                </TableHeader>
                <TableBody>
                {safeCustomers.map((customer, idx) => {
                  const key = keyOf(customer, idx);
                  if (!customer?.id) return null;
                  return (
                  <TableRow key={key}>
                    <TableCell>
                        <div className="flex items-center gap-3">
                            <Avatar>
                                <AvatarImage src={customer.avatar} alt={customer.name} />
                                <AvatarFallback>
                                    {customer.name.split(' ').map(n => n[0]).join('') || <User />}
                                </AvatarFallback>
                            </Avatar>
                            <span className="font-medium">{customer.name}</span>
                        </div>
                    </TableCell>
                    <TableCell>{customer.email}</TableCell>
                    <TableCell className="hidden md:table-cell">
                      {customer.phone}
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            aria-haspopup="true"
                            size="icon"
                            variant="ghost"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                            <span className="sr-only">Toggle menu</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Acciones</DropdownMenuLabel>
                          <DropdownMenuItem onClick={() => handleEditCustomer(customer)}>Editar</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => handleDeleteCustomer(customer.id)} className="text-red-600">
                             <Trash2 className="mr-2 h-4 w-4" />
                             Eliminar
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                )})
              }
            </TableBody>
          </Table>
          )}
        </CardContent>
      </Card>
      <CustomerFormDialog
        open={isDialogOpen}
        onOpenChange={setDialogOpen}
        customer={selectedCustomer}
        onSave={handleSaveCustomer}
      />
    </>
  );
}
