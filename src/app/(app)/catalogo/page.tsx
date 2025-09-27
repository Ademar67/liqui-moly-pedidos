"use client";


import React, { useState, useEffect, useMemo } from "react";
import Image from "next/image";
import { MoreHorizontal, PlusCircle, Download, Trash2, Search } from "lucide-react";
import { collection, onSnapshot, doc, deleteDoc as firestoreDeleteDoc } from "firebase/firestore";
import { db } from '@/lib/firebase';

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
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { ProductFormDialog } from "@/app/(app)/catalogo/product-dialog";
import type { Product } from "@/lib/types";
import { Skeleton } from "@/components/ui/skeleton";
import { addOrUpdateDoc, collectionName } from "@/lib/firestore";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";

const COLLECTION_NAME = collectionName.products;

const keyOf = (p: Product, idx: number) => {
  const raw =
    (typeof p.id === "string" ? p.id.trim() : "") ||
    (p.sku ? String(p.sku).trim() : "");
  return raw !== "" ? raw : `fallback-${idx}`;
};

export default function CatalogoPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isDialogOpen, setDialogOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const { toast } = useToast();

  useEffect(() => {
    const unsub = onSnapshot(collection(db, COLLECTION_NAME), 
        (snap) => {
            const fetchedProducts = snap.docs.map(d => ({ id: d.id, ...d.data() } as Product));
            setProducts(fetchedProducts);
            setIsLoading(false);
        },
        (err) => {
            console.error("Error fetching products:", err);
            setErrorMsg(err.message ?? "Error al cargar productos.");
            setIsLoading(false);
            toast({
                variant: "destructive",
                title: "Error al cargar productos",
                description: "No se pudieron obtener los datos de los productos.",
            });
        }
    );
    return () => unsub();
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
        console.warn("Producto duplicado por key:", k, p);
      }
    });
    return out.sort((a,b) => a.name.localeCompare(b.name));
  }, [products]);
  
  const filteredProducts = useMemo(() => {
    if (!searchTerm) return safeProducts;
    return safeProducts.filter((p) =>
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.category.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [searchTerm, safeProducts]);

  const handleAddProduct = () => {
    setSelectedProduct(null);
    setDialogOpen(true);
  };

  const handleEditProduct = (product: Product) => {
    setSelectedProduct(product);
    setDialogOpen(true);
  };

  const handleDeleteProduct = async (productId: string) => {
    if (!productId) {
      toast({ variant: "destructive", title: "Error", description: "ID de producto inválido." });
      return;
    }
    try {
      const docRef = doc(db, COLLECTION_NAME, productId);
      await firestoreDeleteDoc(docRef);
      toast({
        title: "Producto Eliminado",
        description: "El producto ha sido eliminado correctamente.",
      });
    } catch (error) {
        console.error("Error deleting product:", error);
        toast({
            variant: "destructive",
            title: "Error al eliminar",
            description: "No se pudo eliminar el producto.",
        });
    }
  };

  const handleSaveProduct = async (product: Omit<Product, 'id'>, id?: string) => {
    try {
      await addOrUpdateDoc<Product>(COLLECTION_NAME, product, id);
       toast({
         title: "Producto Guardado",
         description: "El producto se ha guardado correctamente.",
       });
    } catch (error) {
        console.error("Error saving product:", error);
        toast({
            variant: "destructive",
            title: "Error al guardar",
            description: "No se pudo guardar el producto.",
        });
    }
  };
  
  const handleDownloadSheet = (product: Product) => {
    if (!product.technicalSheetUrl || !product.technicalSheetName) {
        toast({ variant: "default", title: "Sin Ficha Técnica", description: "No se encontró una ficha técnica para este producto." });
        return;
    }
    const link = document.createElement("a");
    link.href = product.technicalSheetUrl;
    link.download = product.technicalSheetName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getTypeDisplayName = (type: Product['type']) => {
    switch(type) {
      case 'oil': return 'Aceite';
      case 'treatment': return 'Tratamiento';
      case 'maintenance': return 'Mantenimiento';
      default: return 'General';
    }
  }

  if (isLoading) {
    return (
        <Card>
            <CardHeader>
                <div className="flex items-center justify-between">
                    <div>
                        <CardTitle>Catálogo de Artículos</CardTitle>
                        <CardDescription>Administra todos los productos y servicios.</CardDescription>
                    </div>
                     <Skeleton className="h-10 w-36" />
                </div>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="hidden w-[100px] sm:table-cell">
                           <span className="sr-only">Imagen</span>
                        </TableHead>
                        <TableHead>Nombre</TableHead>
                        <TableHead>SKU</TableHead>
                        <TableHead>Tipo</TableHead>
                        <TableHead>Categoría</TableHead>
                        <TableHead className="hidden md:table-cell">Precio</TableHead>
                        <TableHead>
                          <span className="sr-only">Acciones</span>
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                        {[...Array(5)].map((_, i) => (
                             <TableRow key={i}>
                                <TableCell className="hidden sm:table-cell">
                                    <Skeleton className="h-16 w-16 rounded-md" />
                                </TableCell>
                                <TableCell><Skeleton className="h-5 w-48" /></TableCell>
                                <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                                <TableCell><Skeleton className="h-5 w-20" /></TableCell>
                                <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                                <TableCell className="hidden md:table-cell"><Skeleton className="h-5 w-16" /></TableCell>
                                <TableCell>
                                    <Skeleton className="h-8 w-8" />
                                </TableCell>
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
          <CardTitle>Error en Catálogo</CardTitle>
          <CardDescription className="text-red-600">{errorMsg}</CardDescription>
        </CardHeader>
         <CardContent>
            <p>Ocurrió un error al intentar cargar el catálogo. Por favor, revisa la consola para más detalles.</p>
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
              <CardTitle>Catálogo de Artículos</CardTitle>
              <CardDescription>
                Administra todos los productos y servicios.
              </CardDescription>
            </div>
            <Button onClick={handleAddProduct}>
              <PlusCircle className="mr-2 h-4 w-4" />
              Añadir Artículo
            </Button>
          </div>
        </CardHeader>
        <CardContent>
           <div className="relative mb-4">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Buscar por nombre, SKU o categoría..."
              className="pl-8"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="border rounded-md">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="hidden w-[100px] sm:table-cell">
                  <span className="sr-only">Imagen</span>
                </TableHead>
                <TableHead>Nombre</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Categoría</TableHead>
                <TableHead className="hidden md:table-cell">Precio</TableHead>
                <TableHead>
                  <span className="sr-only">Acciones</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredProducts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8">
                     {searchTerm ? `No se encontraron artículos para "${searchTerm}".` : "No hay artículos en el catálogo."}
                  </TableCell>
                </TableRow>
              ) : (
                filteredProducts.filter(p => p && p.id).map((product, idx) => {
                  const key = keyOf(product, idx);
                  return (
                  <TableRow key={key}>
                    <TableCell className="hidden sm:table-cell">
                      <Image
                        alt={product.name}
                        className="aspect-square rounded-md object-cover"
                        height="64"
                        src={product.image}
                        width="64"
                        data-ai-hint="motor oil bottle"
                        unoptimized 
                      />
                    </TableCell>
                    <TableCell className="font-medium">{product.name}</TableCell>
                    <TableCell>{product.sku}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{getTypeDisplayName(product.type)}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{product.category}</Badge>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      ${product.price.toFixed(2)}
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
                          <DropdownMenuItem onClick={() => handleEditProduct(product)}>Editar</DropdownMenuItem>
                          {product.technicalSheetUrl && (
                            <DropdownMenuItem onClick={() => handleDownloadSheet(product)}>
                              <Download className="mr-2 h-4 w-4" />
                              Descargar Ficha
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => handleDeleteProduct(product.id)} className="text-red-600">
                            <Trash2 className="mr-2 h-4 w-4" />
                            Eliminar
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                )})
              )}
            </TableBody>
          </Table>
          </div>
        </CardContent>
      </Card>
      <ProductFormDialog
        open={isDialogOpen}
        onOpenChange={setDialogOpen}
        product={selectedProduct}
        onSave={handleSaveProduct}
      />
    </>
  );
}

    
