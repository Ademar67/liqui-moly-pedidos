"use client";
import { CardContent } from "@/components/ui/card";

import React, { useState, useEffect, useMemo } from 'react';
import Image from "next/image";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Wrench, MoreVertical, PlusCircle } from "lucide-react";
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


const PRODUCT_TYPE = 'maintenance';

const keyOf = (m: Product, idx: number) => {
  const raw =
    (typeof m?.id === "string" ? m.id.trim() : "") ||
    (m?.name ? String(m.name).trim() : "");
  return raw !== "" ? raw : `fallback-${idx}`;
};


export default function MantenimientoPage() {
    const [maintenanceProducts, setMaintenanceProducts] = useState<Product[]>([]);
    const [selectedMaintenance, setSelectedMaintenance] = useState<Product | null>(null);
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
                setMaintenanceProducts(fetchedData);
                setIsLoading(false);
            },
            (err) => {
                console.error(`Error fetching maintenances:`, err);
                setErrorMsg(err.message ?? "Error al cargar mantenimientos.");
                setIsLoading(false);
                toast({
                    variant: "destructive",
                    title: `Error al cargar mantenimientos`,
                    description: "No se pudieron obtener los datos desde la base de datos.",
                });
            }
        );
        return unsub;
    };

    useEffect(() => {
        const unsubPromise = fetchProducts();
        return () => {
            unsubPromise.then(unsub => unsub && unsub());
        };
    }, []);

    const safeMaintenances = useMemo(() => {
      const seen = new Set<string>();
      const out: Product[] = [];
      (maintenanceProducts ?? []).forEach((m, idx) => {
        const k = keyOf(m, idx);
        if (!seen.has(k)) {
          seen.add(k);
          out.push(m);
        } else {
          console.warn("Mantenimiento duplicado por key:", k, m);
        }
      });
      return out;
    }, [maintenanceProducts]);
    
    const handleAddFromCatalog = () => {
        setCatalogDialogOpen(true);
    };

    const handleEdit = (maintenance: Product) => {
        setSelectedMaintenance(maintenance);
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
          toast({ title: "Quitado", description: "El servicio ha sido quitado de la galería." });
        } catch (error) {
          console.error("Error removing item from gallery:", error);
          toast({ variant: "destructive", title: "Error", description: "No se pudo quitar el elemento de la galería." });
        }
    };

    const handleSave = async (product: Omit<Product, 'id'>, id?: string) => {
        try {
          await addOrUpdateDoc<Product>(collectionName.products, product, id);
          toast({ title: "Guardado", description: "El servicio se ha guardado." });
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
                        <Wrench className="h-6 w-6 text-primary" />
                        <h1 className="text-2xl font-bold">Galería de Mantenimiento</h1>
                    </div>
                     <Skeleton className="h-10 w-44" />
                </div>
                <p className="text-muted-foreground">Explora los diferentes tipos de servicios de mantenimiento.</p>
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
          <CardTitle>Error en Galería de Mantenimiento</CardTitle>
          <CardDescription className="text-red-600">{errorMsg}</CardDescription>
        </CardHeader>
         <CardContent>
            <p>Ocurrió un error al intentar cargar los servicios. Por favor, revisa la consola para más detalles.</p>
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
                    <Wrench className="h-6 w-6 text-primary" />
                    <h1 className="text-2xl font-bold">Galería de Mantenimiento</h1>
                </div>
                 <Button onClick={handleAddFromCatalog}>
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Añadir desde Catálogo
                </Button>
            </div>
            <p className="text-muted-foreground">Explora los diferentes tipos de servicios de mantenimiento.</p>
        </div>

        {safeMaintenances.length === 0 && !isLoading ? (
            <div className="text-center p-8 text-muted-foreground border-2 border-dashed rounded-lg">
                No hay servicios de mantenimiento. Empieza por añadir uno desde el catálogo.
            </div>
        ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {safeMaintenances.map((maintenance, idx) => {
                  const key = keyOf(maintenance, idx);
                  if (!maintenance?.id) return null;
                  return (
                    <Card key={key} className="overflow-hidden flex flex-col group">
                        <CardHeader className="p-0 relative">
                            <Image 
                                src={maintenance.image}
                                alt={`Imagen de ${maintenance.name}`}
                                width={600}
                                height={400}
                                className="object-cover w-full h-48"
                                data-ai-hint={maintenance.hint}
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
                                    <DropdownMenuItem onClick={() => handleEdit(maintenance)}>Editar</DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => handleRemoveFromGallery(maintenance)}>Quitar de la galería</DropdownMenuItem>
                                </DropdownMenuContent>
                                </DropdownMenu>
                            </div>
                        </CardHeader>
                        <div className="p-6 flex-grow flex flex-col">
                            <CardTitle className="text-xl mb-2">{maintenance.name}</CardTitle>
                            <CardDescription>{maintenance.description}</CardDescription>
                        </div>
                    </Card>
                )})}
            </div>
        )}
    </div>
    <ProductFormDialog
        open={isProductDialogOpen}
        onOpenChange={setProductDialogOpen}
        product={selectedMaintenance}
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

    