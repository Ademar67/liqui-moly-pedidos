"use client";

import React, { useState, useEffect, useMemo } from "react";
import Image from "next/image";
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
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { FileText, Search } from "lucide-react";
import jsPDF from "jspdf";
import "jspdf-autotable";
import { format } from "date-fns";

import type { Product, ProductType } from "@/lib/types";
import { getDocs, collectionName } from "@/lib/firestore";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

const keyOf = (p: Product, idx: number) => {
  const raw =
    (typeof p.id === "string" ? p.id.trim() : "") ||
    (p.sku ? String(p.sku).trim() : "");
  return raw !== "" ? raw : `fallback-${idx}`;
};

const typeDisplayNames: Record<ProductType, string> = {
    oil: 'Aceites',
    treatment: 'Tratamientos',
    maintenance: 'Mantenimiento',
    general: 'General',
};

export default function PriceListPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const { toast } = useToast();
  
  // Hardcoded company info for PDF generation
  const companyInfo = {
    name: 'LIQUI MOLY MEXICO',
    address: 'Av. Santa Fe 170, Santa Fe,\nZedec Sta Fé,\nÁlvaro Obregón,\n01210 Ciudad de México',
    phone: '4436188484',
    email: 'ademar.vazquez@liqui-moly.mx',
  };


  useEffect(() => {
    const fetchProducts = async () => {
      setIsLoading(true);
      try {
        const fetchedProducts = await getDocs<Product>(collectionName.products);
        setProducts(fetchedProducts);
      } catch (error) {
        console.error("Error fetching products:", error);
        toast({
            variant: "destructive",
            title: "Error al cargar productos",
            description: "No se pudieron obtener los datos de los productos.",
        });
      } finally {
        setIsLoading(false);
      }
    };
    fetchProducts();
  }, [toast]);

  const safeProducts = useMemo(() => {
    const seen = new Set<string>();
    const out: Product[] = [];
    (products ?? []).forEach((p, idx) => {
      const k = keyOf(p, idx);
      if (!seen.has(k)) {
        seen.add(k);
        out.push(p);
      } else {
        console.warn("Producto duplicado por key en Lista de Precios:", k, p);
      }
    });
    return out.sort((a, b) => a.name.localeCompare(b.name));
  }, [products]);

  const filteredProducts = useMemo(() => {
    if (!searchTerm) return safeProducts;
    return safeProducts.filter((p) =>
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [searchTerm, safeProducts]);

  const groupedProducts = useMemo(() => {
    const source = searchTerm ? filteredProducts : safeProducts;
    return source.reduce((acc, product) => {
        const category = product.category || 'Sin Categoría';
        if (!acc[category]) {
            acc[category] = [];
        }
        acc[category].push(product);
        return acc;
    }, {} as Record<string, Product[]>);
  }, [safeProducts, filteredProducts, searchTerm]);


  const generatePDF = () => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.width || doc.internal.pageSize.getWidth();
    let currentY = 20;

    // Header
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text(companyInfo.name || "LiquiManager", 14, currentY);
    currentY += 10;
    
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    const addressLines = doc.splitTextToSize(companyInfo.address, 80);
    doc.text(addressLines, 14, currentY);
    currentY += (addressLines.length * 4) + 2;


    let rightY = 20;
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text("Lista de Precios", pageWidth - 14, rightY, { align: "right" });
    rightY += 6;
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(`Fecha: ${format(new Date(), 'dd/MM/yyyy')}`, pageWidth - 14, rightY, { align: "right" });
    
    currentY = Math.max(currentY, rightY) + 15;
    
    const productsToExport = searchTerm ? filteredProducts : safeProducts;
    const productsByType = productsToExport.reduce((acc, product) => {
        const type = product.type || 'general';
        if (!acc[type]) {
            acc[type] = [];
        }
        acc[type].push(product);
        return acc;
    }, {} as Record<ProductType, Product[]>);


    // Table
    const tableColumn = ["SKU", "Nombre", "Categoría", "Precio"];
    const tableOrder: ProductType[] = ['oil', 'treatment', 'maintenance', 'general'];

    tableOrder.forEach(type => {
        if(productsByType[type] && productsByType[type].length > 0) {
            
            // Add a title for the product type
            doc.setFontSize(14);
            doc.setFont("helvetica", "bold");
            doc.text(typeDisplayNames[type], 14, currentY);
            currentY += 8;

            const tableRows: (string | number)[][] = [];
            productsByType[type].forEach(product => {
                const productData = [
                    product.sku,
                    product.name,
                    product.category,
                    `$${product.price.toFixed(2)}`,
                ];
                tableRows.push(productData);
            });

            (doc as any).autoTable({
                head: [tableColumn],
                body: tableRows,
                startY: currentY,
                theme: 'striped',
                headStyles: { fillColor: [22, 54, 84] },
                columnStyles: {
                    0: { cellWidth: 30 },
                    3: { halign: 'right' },
                },
                didDrawPage: (data: any) => {
                    // Reset Y for new page
                    currentY = data.cursor.y;
                }
            });
            
            currentY = (doc as any).lastAutoTable.finalY + 15;
        }
    });

    let finalY = currentY;
    const footerY = Math.max(finalY, doc.internal.pageSize.height - 20);

    doc.setLineWidth(0.2);
    doc.line(14, footerY, pageWidth - 14, footerY);
    doc.setFontSize(8);
    doc.text("Precios sujetos a cambio sin previo aviso. Precios incluyen IVA.", 14, footerY + 8);
    doc.text("Generado por LiquiManager", pageWidth-14, footerY + 8, {align: "right"})


    doc.save(`lista-de-precios-${format(new Date(), 'yyyyMMdd')}.pdf`);
  };

  const generatePriceListPDF = () => {
    try {
      generatePDF();
    } catch (error) {
      console.error("Error generating PDF:", error);
      toast({
        variant: "destructive",
        title: "Error al generar PDF",
        description: "No se pudo crear el archivo PDF.",
      });
    }
  };


  if (isLoading) {
    return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
            <div>
                <CardTitle>Lista de Precios</CardTitle>
                <CardDescription>
                  Consulta y busca en la lista de precios de tus productos.
                </CardDescription>
            </div>
            <Skeleton className="h-10 w-32" />
        </div>
      </CardHeader>
      <CardContent>
         <div className="relative mb-4">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Buscar por nombre, categoría o SKU..."
            className="pl-8"
            disabled
          />
        </div>
        <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
            ))}
        </div>
      </CardContent>
    </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
            <div>
                <CardTitle>Lista de Precios</CardTitle>
                <CardDescription>
                  Consulta y busca en la lista de precios de tus productos.
                </CardDescription>
            </div>
            <Button onClick={generatePriceListPDF}>
                <FileText className="mr-2 h-4 w-4" />
                Exportar a PDF
            </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="relative mb-4">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Buscar por nombre, categoría o SKU..."
            className="pl-8"
            value={searchTerm ?? ""}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        <Accordion type="multiple" className="w-full space-y-2" defaultValue={Object.keys(groupedProducts)}>
            {Object.entries(groupedProducts).sort(([catA], [catB]) => catA.localeCompare(catB)).map(([category, products]) => (
                <AccordionItem value={category} key={category} className="border-b-0">
                      <Card className="overflow-hidden">
                        <AccordionTrigger className="p-6 hover:no-underline flex justify-between w-full">
                            <div className="flex items-center gap-3 text-left">
                                  <h3 className="text-lg font-semibold">{category}</h3>
                                  <span className="text-sm font-normal text-muted-foreground">({products.length} productos)</span>
                            </div>
                        </AccordionTrigger>
                        <AccordionContent className="p-0">
                              <div className="border-t">
                                  <Table>
                                    <TableHeader>
                                    <TableRow>
                                        <TableHead className="w-[80px]">Imagen</TableHead>
                                        <TableHead>Nombre del Producto</TableHead>
                                        <TableHead>SKU</TableHead>
                                        <TableHead className="text-right">Precio</TableHead>
                                    </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                    {products.map((product, idx) => (
                                        <TableRow key={keyOf(product, idx)}>
                                        <TableCell>
                                            <Image
                                            alt={product.name}
                                            className="aspect-square rounded-md object-cover"
                                            height="64"
                                            src={product.image}
                                            width="64"
                                            unoptimized
                                            />
                                        </TableCell>
                                        <TableCell className="font-medium">{product.name}</TableCell>
                                        <TableCell>{product.sku}</TableCell>
                                        <TableCell className="text-right font-medium">
                                            ${product.price.toFixed(2)}
                                        </TableCell>
                                        </TableRow>
                                    ))}
                                    </TableBody>
                                </Table>
                              </div>
                        </AccordionContent>
                      </Card>
                </AccordionItem>
            ))}
        </Accordion>
        {Object.keys(groupedProducts).length === 0 && (
            <div className="text-center p-8 text-muted-foreground border rounded-lg">
                No se encontraron productos que coincidan con "{searchTerm}".
            </div>
        )}
      </CardContent>
    </Card>
  );
}
