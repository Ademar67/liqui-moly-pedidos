"use client";

import { CardContent } from "@/components/ui/card";
import React, { useState, useEffect, useMemo } from 'react';
import Image from "next/image";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Droplets, MoreVertical, PlusCircle } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ProductFormDialog } from '@/app/(app)/catalogo/product-dialog';
import type { Product } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { addOrUpdateDoc, collectionName } from "@/lib/firestore";
import { useToast } from "@/hooks/use-toast";
import { AddFromCatalogDialog } from '@/components/layout/add-from-catalog-dialog';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';

const PRODUCT_TYPE = 'oil';

const keyOf = (o: Product, idx: number) => {
  const raw =
    (typeof o?.id === "string" ? o.id.trim() : "") ||
    (o?.name ? String(o.name).trim() : "");
  return raw !== "" ? raw : `fallback-${idx}`;
};


export default function AceitesPage() {
    const [oilProducts, setOilProducts] = useState<Product[]>([]);
    const [selectedOil, setSelectedOil] = useState<Product | null>(null);
    const [isProductDialogOpen, setProductDialogOpen] = useState(false);
    const [isCatalogDialogOpen, setCatalogDialogOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState("");
    const { toast } = useToast();

    const fetchProducts = async () => {
        const q = query(collection(db, collectionName.products), where("type", "==", PRODUCT_TYPE));

        const unsub = onSnapshot(q,
            (snap) => {
                const fetchedData = snap.docs.map(d => ({ id: d.id, ...d.data() } as Product));
                setOilProducts(fetchedData);
                setIsLoading(false);
            },
            (err) => {
                console.error(`Error fetching oils:`, err);
                setErrorMsg(err.message ?? `Error al cargar aceites.`);
                setIsLoading(false);
                toast({
                    variant: "destructive",
                    title: `Error al cargar aceites`,
                    description: "No se pudieron obtener los datos desde la base de datos.",
                });
            }
        );
        return unsub;
    }

    useEffect(() => {
      const unsubPromise = fetchProducts();
      return () => {
          unsubPromise.then(unsub => unsub && unsub());
      };
    }, []);

    const safeOils = useMemo(() => {
      const seen = new Set<string>();
      const out: Product[] = [];
      (oilProducts ?? []).forEach((o, idx) => {
        const k = keyOf(o, idx);
        if (!seen.has(k)) {
          seen.add(k);
          out.push(o);
        } else {
          console.warn("Producto de aceite duplicado por key:", k, o);
        }
      });
      return out;
    }, [oilProducts]);
    
    const handleAddFromCatalog = () => {
        setCatalogDialogOpen(true);
    };

    const handleEdit = (oil: Product) => {
        setSelectedOil(oil);
        setProductDialogOpen(true);
    };
    
    const handleRemoveFromGallery = async (product: Product) => {
      if (!product || !product.id) {
        toast({ variant: "destructive", title: "Error", description: "Producto inválido." });
        return;
      }
      try {
        const { id, ...data } = product;
        await addOrUpdateDoc(collectionName.products, { ...data, type: 'general' }, id);
        // onSnapshot will update the UI, no need to refetch
        toast({ title: "Quitado", description: "El aceite ha sido quitado de la galería." });
      } catch (error) {
        console.error("Error removing item from gallery:", error);
        toast({ variant: "destructive", title: "Error", description: "No se pudo quitar el elemento de la galería." });
      }
    };

    const handleSave = async (product: Omit<Product, 'id'>, id?: string) => {
      try {
        await addOrUpdateDoc<Product>(collectionName.products, product, id);
        toast({ title: "Guardado", description: "El aceite se ha guardado." });
        // onSnapshot will update the UI
      } catch (error) {
        console.error("Error saving item:", error);
        toast({ variant: "destructive", title: "Error", description: "No se pudo guardar el elemento." });
      }
    };


  if (isLoading) {
    return (
        <div className="space-y-6">
            <div>
                <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                        <Droplets className="h-6 w-6 text-primary" />
                        <h1 className="text-2xl font-bold">Galería de Aceites</h1>
                    </div>
                     <Skeleton className="h-10 w-44" />
                </div>
                <p className="text-muted-foreground">Explora los diferentes tipos de aceites.</p>
            </div>
             <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[...Array(6)].map((_, index) => (
                    <Card key={index}>
                         <CardHeader className="p-0">
                           <Skeleton className="w-full h-48" />
                         </CardHeader>
                         <div className="p-6">
                            <Skeleton className="h-6 w-3/4 mb-2" />
                            <Skeleton className="h-4 w-full" />
                            <Skeleton className="h-4 w-5/6 mt-1" />
                         </div>
                    </Card>
                ))}
            </div>
        </div>
    );
  }

  if (errorMsg) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Error en Galería de Aceites</CardTitle>
          <CardDescription className="text-red-600">{errorMsg}</CardDescription>
        </CardHeader>
         <CardContent>
            <p>Ocurrió un error al intentar cargar los aceites. Por favor, revisa la consola para más detalles.</p>
        </CardContent>
      </Card>
    );
  }


  return (
    <>
    <div className="space-y-6">
        <div>
            <div className="flex justify-between items-start">
                <div className="flex items-center gap-2">
                    <Droplets className="h-6 w-6 text-primary" />
                    <h1 className="text-2xl font-bold">Galería de Aceites</h1>
                </div>
                 <Button onClick={handleAddFromCatalog}>
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Añadir desde Catálogo
                </Button>
            </div>
            <p className="text-muted-foreground">Explora los diferentes tipos de aceites.</p>
        </div>
        
        {safeOils.length === 0 && !isLoading ? (
            <div className="text-center p-8 text-muted-foreground border-2 border-dashed rounded-lg">
                No hay aceites definidos. Empieza por añadir uno desde el catálogo.
            </div>
        ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {safeOils.map((oil, idx) => {
                  const key = keyOf(oil, idx);
                  if (!oil?.id) return null;
                  return (
                    <Card key={key} className="overflow-hidden flex flex-col group">
                        <CardHeader className="p-0 relative">
                            <Image 
                                src={oil.image}
                                alt={`Imagen de ${oil.name}`}
                                width={600}
                                height={400}
                                className="object-cover w-full h-48"
                                data-ai-hint={oil.hint}
                                unoptimized
                            />
                            <div className="absolute top-2 right-2">
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                    <Button
                                    size="icon"
                                    variant="secondary"
                                    className="h-8 w-8 bg-background/70 hover:bg-background"
                                    >
                                    <MoreVertical className="h-4 w-4" />
                                    <span className="sr-only">Más opciones</span>
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                    <DropdownMenuItem onClick={() => handleEdit(oil)}>Editar</DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => handleRemoveFromGallery(oil)}>Quitar de la galería</DropdownMenuItem>
                                </DropdownMenuContent>
                                </DropdownMenu>
                            </div>
                        </CardHeader>
                        <div className="p-6 flex-grow flex flex-col">
                            <CardTitle className="text-xl mb-2">{oil.name}</CardTitle>
                            <CardDescription>{oil.description}</CardDescription>
                        </div>
                    </Card>
                )})}
            </div>
        )}
    </div>
    <ProductFormDialog
        open={isProductDialogOpen}
        onOpenChange={setProductDialogOpen}
        product={selectedOil}
        onSave={handleSave}
        disableTypeChange={true}
      />
    <AddFromCatalogDialog
        open={isCatalogDialogOpen}
        onOpenChange={setCatalogDialogOpen}
        productType={PRODUCT_TYPE}
        onSuccess={() => { /* onSnapshot handles updates */ }}
        />
    </>
  );
}

    