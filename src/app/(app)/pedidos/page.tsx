"use client";

import { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import { collection, onSnapshot, query, orderBy, limit, deleteDoc, doc } from "firebase/firestore";
import Link from "next/link";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PlusCircle, MoreHorizontal } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { format, parseISO } from 'date-fns';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";

const ORDERS_COLLECTION = "orders";

type Order = {
  id: string;
  customerName: string;
  date: string; // ISO String
  status: 'Pendiente' | 'Procesando' | 'Enviado' | 'Entregado' | 'Cancelado';
  total: number;
};

export default function PedidosPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const { toast } = useToast();

  useEffect(() => {
    const q = query(
      collection(db, ORDERS_COLLECTION),
      orderBy("date", "desc"),
      limit(100)
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }));
        setOrders(rows as Order[]);
        setLoading(false);
      },
      (err) => {
        console.error("Error fetching orders:", err);
        setErrorMsg(err.message ?? "Error al cargar pedidos.");
        setLoading(false);
      }
    );
    return () => unsub();
  }, []);
  
  const handleDeleteOrder = async (orderId: string) => {
    if (!orderId) {
        toast({ variant: "destructive", title: "Error", description: "ID de pedido inválido." });
        return;
    }
    try {
        const docRef = doc(db, ORDERS_COLLECTION, orderId);
        await deleteDoc(docRef);
        toast({
            title: "Pedido Eliminado",
            description: "El pedido ha sido eliminado correctamente.",
        });
        // Real-time listener will update the UI automatically
    } catch (error) {
        console.error("Error deleting order:", error);
        toast({
            variant: "destructive",
            title: "Error al eliminar",
            description: "No se pudo eliminar el pedido.",
        });
    }
  };


  if (loading) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Pedidos</CardTitle>
              <CardDescription>Supervisa y gestiona los pedidos de tus clientes.</CardDescription>
            </div>
            <Skeleton className="h-10 w-40" />
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Pedido</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead className="hidden md:table-cell">Fecha</TableHead>
                <TableHead className="hidden md:table-cell">Estado</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead><span className="sr-only">Acciones</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[...Array(5)].map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-40" /></TableCell>
                  <TableCell className="hidden md:table-cell"><Skeleton className="h-5 w-24" /></TableCell>
                  <TableCell className="hidden md:table-cell"><Skeleton className="h-6 w-24" /></TableCell>
                  <TableCell className="text-right"><Skeleton className="h-5 w-20 ml-auto" /></TableCell>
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
          <CardTitle>Error en Pedidos</CardTitle>
          <CardDescription className="text-red-600">{errorMsg}</CardDescription>
        </CardHeader>
         <CardContent>
            <p>Ocurrió un error al intentar cargar los pedidos. Por favor, revisa la consola para más detalles y asegúrate de que la configuración de Firebase y las reglas de seguridad sean correctas.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Pedidos</CardTitle>
            <CardDescription>Supervisa y gestiona los pedidos de tus clientes.</CardDescription>
          </div>
          <Button asChild>
            <Link href="/pedidos/nuevo">
              <PlusCircle className="mr-2 h-4 w-4" />
              Nuevo Pedido
            </Link>
          </Button>
        </div>
      </CardHeader>

      <CardContent>
        {orders.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center border rounded-lg">
            <p className="text-lg font-medium mb-2">Aún no hay pedidos</p>
            <p className="text-muted-foreground mb-4">Crea tu primer pedido para empezar.</p>
             <Button asChild>
                <Link href="/pedidos/nuevo">
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Crear pedido
                </Link>
            </Button>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Pedido</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead className="hidden md:table-cell">Fecha</TableHead>
                <TableHead className="hidden md:table-cell">Estado</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead><span className="sr-only">Acciones</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell className="font-medium">#{order.id.slice(0, 6)}</TableCell>
                  <TableCell>{order.customerName ?? "—"}</TableCell>
                  <TableCell className="hidden md:table-cell">
                    {order.date ? format(parseISO(order.date), 'dd/MM/yyyy') : '—'}
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    <Badge variant={order.status === 'Entregado' ? 'default' : 'outline'}>{order.status ?? '—'}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {typeof order.total === "number" ? `$${order.total.toFixed(2)}` : "—"}
                  </TableCell>
                   <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button aria-haspopup="true" size="icon" variant="ghost">
                              <MoreHorizontal className="h-4 w-4" />
                              <span className="sr-only">Toggle menu</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Acciones</DropdownMenuLabel>
                            <DropdownMenuItem>Ver/Editar</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleDeleteOrder(order.id)}>Eliminar</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
