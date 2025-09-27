
"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Table, TableBody, TableCell, TableRow, TableHeader, TableHead } from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import { getDocs, addOrUpdateDoc } from '@/lib/firestore';
import type { Product, ProductType } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '../ui/skeleton';

interface AddFromCatalogDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  productType: ProductType;
  onSuccess: () => void;
}

const keyOf = (p: Product, idx: number): string => {
  const raw =
    (typeof p?.id === "string" ? p.id.trim() : "") ||
    (p?.sku ? String(p.sku).trim() : "") ||
    (p?.name ? String(p.name).trim() : "");
  return raw !== "" ? raw : `fallback-${idx}`;
};


export function AddFromCatalogDialog({ open, onOpenChange, productType, onSuccess }: AddFromCatalogDialogProps) {
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  const typeNameMap = {
    oil: 'aceites',
    treatment: 'tratamientos',
    maintenance: 'servicios de mantenimiento',
    general: 'productos generales',
  }

  const dialogTitle = `Añadir a ${typeNameMap[productType] || 'la galería'}`;
  const dialogDescription = `Selecciona los productos del catálogo que deseas clasificar como ${typeNameMap[productType]}.`;
  
  const availableProducts = useMemo(() => {
    // Show all products that are NOT of the current type
    return allProducts.filter(p => p && p.type !== productType);
  }, [allProducts, productType]);

  useEffect(() => {
    if (open) {
      const fetchProducts = async () => {
        setIsLoading(true);
        try {
          const products = await getDocs<Product>('products');
          setAllProducts(products);
        } catch (error) {
          console.error("Error fetching products:", error);
          toast({ variant: 'destructive', title: 'Error', description: 'No se pudieron cargar los productos del catálogo.' });
        } finally {
          setIsLoading(false);
        }
      };
      fetchProducts();
    } else {
      // Reset state on close
      setSelectedProductIds([]);
    }
  }, [open, toast]);

  const handleToggleSelection = (productId: string) => {
    setSelectedProductIds(prev =>
      prev.includes(productId) ? prev.filter(id => id !== productId) : [...prev, productId]
    );
  };

  const handleSave = async () => {
    if (selectedProductIds.length === 0) {
      toast({ variant: 'destructive', title: 'Nada seleccionado', description: 'Por favor, selecciona al menos un producto.' });
      return;
    }
    setIsSaving(true);
    try {
      const productsToUpdate = allProducts.filter(p => p && selectedProductIds.includes(p.id));
      
      const promises = productsToUpdate.map(product => {
        const { id, ...data } = product;
        if (!id) return Promise.resolve();
        // This will change the product's type to the one for the current gallery
        return addOrUpdateDoc('products', { ...data, type: productType }, id);
      });
      
      await Promise.all(promises);

      toast({ title: 'Éxito', description: `${selectedProductIds.length} producto(s) añadido(s) correctamente.` });
      onSuccess(); // Refresca la lista en la página padre
      onOpenChange(false);
    } catch (error) {
      console.error("Error updating products:", error);
      toast({ variant: 'destructive', title: 'Error', description: 'No se pudieron actualizar los productos.' });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{dialogTitle}</DialogTitle>
          <DialogDescription>{dialogDescription}</DialogDescription>
        </DialogHeader>
        
        <ScrollArea className="h-96 border rounded-md">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead className="w-[50px]"></TableHead>
                        <TableHead>Nombre</TableHead>
                        <TableHead>SKU</TableHead>
                        <TableHead>Categoría</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {isLoading ? (
                        [...Array(5)].map((_, i) => (
                            <TableRow key={i}>
                                <TableCell><Skeleton className="h-5 w-5" /></TableCell>
                                <TableCell><Skeleton className="h-5 w-48" /></TableCell>
                                <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                                <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                            </TableRow>
                        ))
                    ) : availableProducts.length > 0 ? (
                        availableProducts.map((product, idx) => {
                          if (!product?.id) return null;
                          return (
                            <TableRow key={keyOf(product, idx)}>
                                <TableCell>
                                    <Checkbox
                                        checked={selectedProductIds.includes(product.id)}
                                        onCheckedChange={() => handleToggleSelection(product.id)}
                                        id={`checkbox-${product.id}`}
                                        aria-label={`Seleccionar ${product.name}`}
                                    />
                                </TableCell>
                                <TableCell className="font-medium">{product.name}</TableCell>
                                <TableCell>{product.sku}</TableCell>
                                <TableCell>{product.category}</TableCell>
                            </TableRow>
                          )
                        })
                    ) : (
                        <TableRow>
                            <TableCell colSpan={4} className="text-center h-24">
                                No hay más productos disponibles para añadir.
                            </TableCell>
                        </TableRow>
                    )}
                </TableBody>
            </Table>
        </ScrollArea>
        
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={handleSave} disabled={isSaving || selectedProductIds.length === 0}>
            {isSaving ? 'Guardando...' : `Añadir ${selectedProductIds.length} producto(s)`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
