"use client";


import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Search,
  Trash2,
  FileText,
} from "lucide-react";
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import type { Customer, Product, Order } from "@/lib/types";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import {format, parseISO} from "date-fns";
import Image from "next/image";
import { useRouter } from 'next/navigation'
import { getDocs, addOrUpdateDoc, collectionName } from "@/lib/firestore";
import { Skeleton } from "@/components/ui/skeleton";


type OrderItem = Product & { quantity: number; discounts: (number | string)[] };

const keyOf = (p: Product, idx: number) => {
  const raw =
    (typeof p.id === "string" ? p.id.trim() : "") ||
    (p.sku ? String(p.sku).trim() : "");
  return raw !== "" ? raw : `fallback-${idx}`;
};


export default function NewOrderPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [isPopoverOpen, setPopoverOpen] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  // Hardcoded company info for PDF generation
  const companyInfo = {
    name: 'LIQUI MOLY MEXICO',
    address: 'Av. Santa Fe 170, Santa Fe, Álvaro Obregón, 01210 CDMX',
    phone: '4436188484',
    email: 'ademar.vazquez@liqui-moly.mx',
  };

  const [notes, setNotes] = useState("");
  const [paymentTerms, setPaymentTerms] = useState("contado");
  const [validity, setValidity] = useState("15");

  useEffect(() => {
    const fetchData = async () => {
        setIsLoading(true);
        try {
            const [fetchedCustomers, fetchedProducts] = await Promise.all([
                getDocs<Customer>(collectionName.customers),
                getDocs<Product>(collectionName.products)
            ]);
            setCustomers(fetchedCustomers);
            setProducts(fetchedProducts);
        } catch (error) {
            console.error("Failed to fetch data:", error);
            toast({
                variant: "destructive",
                title: "Error",
                description: "No se pudieron cargar los clientes y productos.",
            });
        } finally {
            setIsLoading(false);
        }
    };
    fetchData();
  }, [toast]);

  const filteredProducts = useMemo(() => {
    if (!searchTerm) return [];
    return products.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [searchTerm, products]);

  const handleAddProduct = (product: Product) => {
    setOrderItems(prevItems => {
        const existingItem = prevItems.find(item => item.id === product.id);
        if (existingItem) {
            return prevItems.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
        }
        return [...prevItems, { ...product, quantity: 1, discounts: ['', '', ''] }];
    });
    setSearchTerm("");
    setPopoverOpen(false);
  };
  
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchTerm(value);
    setPopoverOpen(value.length > 0);
  }

  const handleQuantityChange = (productId: string, quantity: number) => {
    if (quantity < 1) {
      handleRemoveProduct(productId);
      return;
    }
    setOrderItems(prevItems => 
        prevItems.map(item => item.id === productId ? { ...item, quantity } : item)
    );
  };

  const handleRemoveProduct = (productId: string) => {
    setOrderItems(prevItems => prevItems.filter(item => item.id !== productId));
  }

  const handleDiscountChange = (productId: string, discountIndex: number, value: string) => {
    setOrderItems(prevItems => 
      prevItems.map(item => {
        if (item.id === productId) {
          const newDiscounts = [...item.discounts];
          newDiscounts[discountIndex] = value;
          return { ...item, discounts: newDiscounts };
        }
        return item;
      })
    );
  };

  const calculateItemSubtotal = (item: OrderItem) => {
    const baseTotal = item.price * item.quantity;
    const subtotalWithDiscounts = item.discounts.reduce((currentSubtotal, discount) => {
      const discountValue = parseFloat(discount as string);
      if (!isNaN(discountValue) && discountValue > 0) {
        return currentSubtotal * (1 - discountValue / 100);
      }
      return currentSubtotal;
    }, baseTotal);
    return subtotalWithDiscounts;
  }

  const summary = useMemo(() => {
    const subtotal = orderItems.reduce((acc, item) => acc + (item.price * item.quantity), 0);
    const total = orderItems.reduce((acc, item) => acc + calculateItemSubtotal(item), 0);
    const discountAmount = subtotal - total;

    return {
        subtotal,
        discountAmount,
        total
    };
  }, [orderItems]);

  const getPaymentTermsText = (term: string) => {
    switch (term) {
        case 'contado': return 'Contado';
        case 'credito': return 'Crédito';
        case 'anticipado': return 'Pago Anticipado';
        default: return '';
    }
  };

  const handleSaveOrder = async () => {
     if (!selectedCustomerId) {
      toast({ variant: "destructive", title: "Cliente no seleccionado" });
      return;
    }
    if (orderItems.length === 0) {
      toast({ variant: "destructive", title: "No hay productos en el pedido" });
      return;
    }

    const selectedCustomer = customers.find(c => c.id === selectedCustomerId);
    if (!selectedCustomer) return;

    const newOrder: Omit<Order, 'id'> = {
        customerId: selectedCustomerId,
        customerName: selectedCustomer.name,
        date: new Date().toISOString(), // Use ISO string for consistency
        status: 'Pendiente',
        total: summary.total,
        items: orderItems.map(({id, name, quantity, price}) => ({productId: id, productName: name, quantity, price})),
        notes,
        paymentTerms,
    }

    try {
        await addOrUpdateDoc(collectionName.orders, newOrder);
        toast({
            title: "Pedido Guardado",
            description: "El nuevo pedido se ha guardado correctamente.",
        });
        router.push('/pedidos');
    } catch (error) {
        console.error("Error saving order:", error);
        toast({
            variant: "destructive",
            title: "Error",
            description: "No se pudo guardar el pedido.",
        });
    }
  }
  
  const generatePDF = () => {
    if (!selectedCustomerId) {
        toast({
            variant: "destructive",
            title: "Cliente no seleccionado",
            description: "Por favor, selecciona un cliente para generar la cotización.",
        });
        return;
    }
    if (orderItems.length === 0) {
        toast({
            variant: "destructive",
            title: "No hay productos",
            description: "Por favor, añade al menos un producto al pedido.",
        });
        return;
    }
    const selectedCustomer = customers.find(c => c.id === selectedCustomerId);
    if (!selectedCustomer) return;

    const doc = new jsPDF();
    const pageHeight = doc.internal.pageSize.height || doc.internal.pageSize.getHeight();
    const pageWidth = doc.internal.pageSize.width || doc.internal.pageSize.getWidth();
    const quoteNumber = `COT-${Date.now().toString().slice(-6)}`;
    const date = new Date();
    const dateStr = format(date, 'dd/MM/yyyy');
    let currentY = 20;

    // Company Info
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text(companyInfo.name, 14, currentY);
    currentY += 6;

    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    const addressLines = doc.splitTextToSize(companyInfo.address, 80);
    doc.text(addressLines, 14, currentY);
    currentY += (addressLines.length * 4) + 2;
    doc.text(`Tel: ${companyInfo.phone}`, 14, currentY);
    currentY += 4;
    doc.text(`Email: ${companyInfo.email}`, 14, currentY);

    // Quote Info (right side)
    let rightY = 20;
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text(`Fecha:`, pageWidth - 60, rightY, { align: "left" });
    doc.setFont("helvetica", "normal");
    doc.text(dateStr, pageWidth - 14, rightY, { align: "right" });
    rightY += 6;

    doc.setFont("helvetica", "bold");
    doc.text(`Cotización #:`, pageWidth - 60, rightY, { align: "left" });
    doc.setFont("helvetica", "normal");
    doc.text(quoteNumber, pageWidth - 14, rightY, { align: "right" });
    
    // Client Info
    currentY = Math.max(currentY, rightY) + 15; 
    doc.setFont("helvetica", "bold");
    doc.text("Cliente:", 14, currentY);
    currentY += 5;
    doc.setFont("helvetica", "normal");
    doc.text(selectedCustomer.name, 14, currentY);
    currentY += 10;


    // Table
    const tableColumn = ["SKU", "Producto", "Cantidad", "Precio Unit.", "Subtotal"];
    const tableRows: (string | number)[][] = [];

    orderItems.forEach(item => {
      const itemData = [
        item.sku,
        item.name,
        item.quantity,
        `$${item.price.toFixed(2)}`,
        `$${calculateItemSubtotal(item).toFixed(2)}`,
      ];
      tableRows.push(itemData);
    });

    (doc as any).autoTable({
        head: [tableColumn],
        body: tableRows,
        startY: currentY,
        theme: 'striped',
        headStyles: { fillColor: [22, 54, 84], textColor: 255 },
        styles: { fontSize: 9 },
        columnStyles: {
            0: { cellWidth: 30 },
            2: { halign: 'center' },
            3: { halign: 'right' },
            4: { halign: 'right' },
        }
    });

    // Summary
    let finalY = (doc as any).lastAutoTable.finalY + 10;
    
    const summaryX = pageWidth - 60;
    const valueX = pageWidth - 14;

    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(`Subtotal:`, summaryX, finalY, { align: 'right' });
    doc.text(`$${summary.subtotal.toFixed(2)}`, valueX, finalY, {align: 'right'});
    finalY += 6;
    
    doc.text(`Descuentos:`, summaryX, finalY, { align: 'right' });
    doc.text(`-$${summary.discountAmount.toFixed(2)}`, valueX, finalY, {align: 'right'});
    finalY += 6;
    
    doc.setFont("helvetica", "bold");
    doc.text(`Total:`, summaryX, finalY, { align: 'right' });
    doc.text(`$${summary.total.toFixed(2)}`, valueX, finalY, {align: 'right'});

    // Conditions
    let conditionsY = (doc as any).lastAutoTable.finalY + 10;
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text("Condiciones:", 14, conditionsY);
    conditionsY += 5;
    
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text(`- Condiciones de pago: ${getPaymentTermsText(paymentTerms)}`, 14, conditionsY);
    conditionsY += 5;
    doc.text(`- Validez de la cotización: ${validity} días`, 14, conditionsY);
    
    if (notes) {
        conditionsY += 10;
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.text("Notas:", 14, conditionsY);
        conditionsY += 5;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        const splitNotes = doc.splitTextToSize(notes, pageWidth - 30);
        doc.text(splitNotes, 14, conditionsY);
    }
    
    // Footer
    const pageCount = (doc as any).internal.getNumberOfPages();
    for(let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        const footerY = pageHeight - 10;
        doc.setFontSize(8);
        doc.text(`Página ${i} de ${pageCount}`, 14, footerY);
        doc.text("Generado por LiquiManager", pageWidth - 14, footerY, {align: 'right'});
    }


    doc.save(`cotizacion-${quoteNumber}.pdf`);
  }

  const generateQuotePDF = () => {
    try {
      generatePDF();
    } catch(e) {
      console.error("Error generating PDF:", e);
      toast({
        variant: "destructive",
        title: "Error al generar PDF",
        description: "No se pudo crear el archivo PDF.",
      });
    }
  };


  if (isLoading) {
    return (
        <div className="flex flex-col gap-4">
             <div className="flex items-center gap-4">
                <Skeleton className="h-10 w-10" />
                <div className="space-y-1">
                    <Skeleton className="h-7 w-48" />
                    <Skeleton className="h-4 w-72" />
                </div>
            </div>
             <div className="grid md:grid-cols-3 gap-6">
                <div className="md:col-span-2 space-y-6">
                    <Card>
                        <CardHeader><CardTitle>Detalles del Pedido</CardTitle></CardHeader>
                        <CardContent className="grid md:grid-cols-2 gap-6">
                            <div className="space-y-2"><Skeleton className="h-4 w-16" /><Skeleton className="h-10 w-full" /></div>
                            <div className="space-y-2"><Skeleton className="h-4 w-24" /><Skeleton className="h-10 w-full" /></div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader><CardTitle>Items del Pedido</CardTitle></CardHeader>
                        <CardContent>
                             <div className="text-center py-8 text-muted-foreground">
                                Cargando...
                            </div>
                        </CardContent>
                    </Card>
                </div>
                <div className="md:col-span-1 space-y-6">
                    <Card>
                         <CardHeader><CardTitle>Resumen</CardTitle></CardHeader>
                         <CardContent><Skeleton className="h-20 w-full" /></CardContent>
                    </Card>
                     <Card>
                         <CardHeader><CardTitle>Acciones</CardTitle></CardHeader>
                         <CardContent><Skeleton className="h-28 w-full" /></CardContent>
                    </Card>
                </div>
             </div>
        </div>
    )
  };

  return (
    <div className="flex flex-col gap-4">
        <div className="flex items-center gap-4">
          <Button asChild variant="outline" size="icon">
            <Link href="/pedidos">
              <ArrowLeft className="h-4 w-4" />
              <span className="sr-only">Volver</span>
            </Link>
          </Button>
          <div className="flex flex-col">
            <h1 className="text-2xl font-bold">Nuevo Pedido</h1>
            <p className="text-muted-foreground">
                Rellena los detalles para crear un nuevo pedido.
            </p>
          </div>
        </div>

      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-2 grid gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Detalles del Pedido</CardTitle>
            </CardHeader>
            <CardContent className="grid md:grid-cols-2 gap-6">
              <div className="grid gap-2">
                <Label htmlFor="customer">Cliente</Label>
                <Select onValueChange={setSelectedCustomerId} value={selectedCustomerId}>
                  <SelectTrigger id="customer">
                    <SelectValue placeholder="Selecciona un cliente" />
                  </SelectTrigger>
                  <SelectContent>
                    {customers.map((customer) => (
                      <SelectItem key={customer.id} value={customer.id}>{customer.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="search-product">Añadir Productos</Label>
                <Popover open={isPopoverOpen} onOpenChange={setPopoverOpen}>
                  <PopoverTrigger asChild>
                    <div className="relative">
                      <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                      <Input
                        type="search"
                        id="search-product"
                        placeholder="Buscar producto..."
                        className="pl-8"
                        value={searchTerm}
                        onChange={handleSearchChange}
                        autoComplete="off"
                      />
                    </div>
                  </PopoverTrigger>
                  <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                    <ScrollArea className="h-[200px]">
                      {filteredProducts.length > 0 ? (
                        filteredProducts.map((product, idx) => (
                          <div
                            key={keyOf(product, idx)}
                            className="p-2 hover:bg-muted cursor-pointer"
                            onClick={() => handleAddProduct(product)}
                          >
                            {product.name}
                          </div>
                        ))
                      ) : (
                        <div className="p-2 text-center text-sm text-muted-foreground">
                            {searchTerm ? "No se encontraron productos." : "Empieza a escribir para buscar."}
                        </div>
                      )}
                    </ScrollArea>
                  </PopoverContent>
                </Popover>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Items del Pedido</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Producto</TableHead>
                    <TableHead className="w-[120px]">Cantidad</TableHead>
                    <TableHead className="w-[240px]">Descuentos (%)</TableHead>
                    <TableHead className="w-[100px] text-right">Subtotal</TableHead>
                    <TableHead className="w-[40px]"><span className="sr-only">Eliminar</span></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orderItems.length === 0 ? (
                    <TableRow>
                        <TableCell colSpan={5} className="text-center py-8">
                        No hay productos en el pedido.
                        </TableCell>
                    </TableRow>
                  ) : (
                    orderItems.map(item => (
                        <TableRow key={item.id}>
                            <TableCell className="font-medium">{item.name}<br/><span className="text-xs text-muted-foreground">${item.price.toFixed(2)} c/u (IVA Incl.)</span></TableCell>
                            <TableCell>
                                <Input 
                                    type="number"
                                    min="1"
                                    value={item.quantity}
                                    onChange={(e) => handleQuantityChange(item.id, parseInt(e.target.value, 10))}
                                    className="w-20"
                                />
                            </TableCell>
                            <TableCell>
                              <div className="flex gap-1">
                                {item.discounts.map((discount, index) => (
                                  <Input
                                    key={index}
                                    type="number"
                                    placeholder="%"
                                    value={discount}
                                    onChange={(e) => handleDiscountChange(item.id, index, e.target.value)}
                                    className="w-16"
                                  />
                                ))}
                              </div>
                            </TableCell>
                            <TableCell className="text-right">${calculateItemSubtotal(item).toFixed(2)}</TableCell>
                            <TableCell>
                                <Button variant="ghost" size="icon" onClick={() => handleRemoveProduct(item.id)}>
                                    <Trash2 className="h-4 w-4" />
                                    <span className="sr-only">Eliminar</span>
                                </Button>
                            </TableCell>
                        </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
        <div className="md:col-span-1 grid gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Resumen</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4">
              <div className="space-y-2">
                <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>${summary.subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Descuentos</span>
                    <span>-${summary.discountAmount.toFixed(2)}</span>
                </div>
                 <div className="flex justify-between font-bold text-lg">
                    <span>Total</span>
                    <span>${summary.total.toFixed(2)}</span>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Acciones</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4">
                <div className="grid grid-cols-2 gap-4">
                     <div className="grid gap-2">
                        <Label htmlFor="payment-terms">Condiciones</Label>
                        <Select value={paymentTerms} onValueChange={setPaymentTerms}>
                            <SelectTrigger id="payment-terms">
                                <SelectValue placeholder="Contado" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="contado">Contado</SelectItem>
                                <SelectItem value="credito">Crédito</SelectItem>
                                <SelectItem value="anticipado">Pago Anticipado</SelectItem>
                            </SelectContent>
                        </Select>
                     </div>
                     <div className="grid gap-2">
                        <Label htmlFor="validity">Validez (días)</Label>
                        <Input id="validity" value={validity} onChange={(e) => setValidity(e.target.value)} />
                     </div>
                </div>
                <div className="grid gap-2">
                    <Label htmlFor="notes">Notas</Label>
                    <Textarea id="notes" placeholder="Añade notas o comentarios al pedido..." value={notes} onChange={(e) => setNotes(e.target.value)} />
                </div>
                <div className="grid grid-cols-2 gap-2">
                    <Button className="w-full" onClick={handleSaveOrder}>Guardar Pedido</Button>
                    <Button variant="outline" className="w-full" onClick={generateQuotePDF}>
                        <FileText className="mr-2 h-4 w-4" />
                        Generar PDF
                    </Button>
                </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
