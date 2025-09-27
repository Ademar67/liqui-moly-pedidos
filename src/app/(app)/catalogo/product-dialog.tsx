"use client";


import React, { useState, useEffect } from "react";
import Image from "next/image";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Upload, Package } from "lucide-react";
import type { Product } from "@/lib/types";
import { useToast } from "@/hooks/use-toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface ProductFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: Product | null;
  onSave: (product: Omit<Product, 'id'>, id?: string) => void;
  disableTypeChange?: boolean;
}

const getInitialFormData = (product: Product | null): Partial<Product> => {
  if (product) {
    return {
        ...product,
        name: product.name || '',
        sku: product.sku || '',
        type: product.type || 'general',
        category: product.category || '',
        description: product.description || '',
        price: product.price ?? 0,
        stock: product.stock ?? 0,
        image: product.image || `https://picsum.photos/seed/${product.id}/400`,
        hint: product.hint || '',
        technicalSheetUrl: product.technicalSheetUrl || '',
        technicalSheetName: product.technicalSheetName || '',
    };
  }
  return {
    name: '',
    sku: '',
    type: 'general',
    category: '',
    description: '',
    price: 0,
    stock: 0,
    image: `https://picsum.photos/seed/new-product-${Date.now()}/400`,
    hint: '',
    technicalSheetUrl: '',
    technicalSheetName: '',
  };
};

export function ProductFormDialog({ open, onOpenChange, product, onSave, disableTypeChange = false }: ProductFormDialogProps) {
  const [formData, setFormData] = useState<Partial<Product>>(getInitialFormData(product));
  const { toast } = useToast();

  useEffect(() => {
    if (open) {
      setFormData(getInitialFormData(product));
    }
  }, [product, open]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { id, value } = e.target;
    setFormData((prev) => ({ ...prev, [id]: value }));
  };
  
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, image: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const isFormValid = formData &&
                        formData.name &&
                        String(formData.name).trim() !== '' &&
                        formData.sku &&
                        String(formData.sku).trim() !== '' &&
                        formData.type &&
                        formData.category &&
                        String(formData.category).trim() !== '' &&
                        formData.price !== undefined &&
                        String(formData.price).trim() !== '';

    if(isFormValid) {
      const productToSave: Omit<Product, 'id'> = {
        sku: formData.sku!,
        name: formData.name!,
        category: formData.category!,
        price: Number(formData.price),
        image: formData.image || `https://picsum.photos/seed/${product?.id || 'new'}/400`,
        stock: formData.stock || 0,
        type: formData.type!,
        description: formData.description || '',
        hint: formData.hint || '',
        technicalSheetUrl: formData.technicalSheetUrl || '',
        technicalSheetName: formData.technicalSheetName || '',
      };

      onSave(productToSave, product?.id);
      onOpenChange(false);
    } else {
      toast({
        variant: "destructive",
        title: "Campos Incompletos",
        description: "Por favor, rellene todos los campos obligatorios (Nombre, SKU, Tipo, Categoría, Precio).",
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[625px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{product ? "Editar Producto" : "Añadir Nuevo Artículo"}</DialogTitle>
            <DialogDescription>
              {product ? "Actualiza la información del artículo." : "Rellena los detalles del nuevo artículo."}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="name" className="text-right">Nombre</Label>
              <Input id="name" value={formData.name || ""} onChange={handleChange} className="col-span-3" required />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="sku" className="text-right">SKU</Label>
              <Input id="sku" value={formData.sku || ""} onChange={handleChange} className="col-span-3" required />
            </div>
             <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="type" className="text-right">Tipo</Label>
                <Select 
                    value={formData.type || 'general'} 
                    onValueChange={(value) => setFormData(prev => ({...prev, type: value as any}) )}
                    disabled={disableTypeChange}
                    >
                  <SelectTrigger className="col-span-3">
                    <SelectValue placeholder="Selecciona un tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="general">Producto General</SelectItem>
                    <SelectItem value="oil">Aceite</SelectItem>
                    <SelectItem value="treatment">Tratamiento</SelectItem>
                    <SelectItem value="maintenance">Mantenimiento</SelectItem>
                  </SelectContent>
                </Select>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="category" className="text-right">Categoría</Label>
              <Input id="category" value={formData.category || ""} onChange={handleChange} className="col-span-3" required placeholder="Ej: Aditivos, Aceites de Motor..."/>
            </div>
             <div className="grid grid-cols-4 items-start gap-4">
              <Label htmlFor="description" className="text-right pt-2">Descripción</Label>
              <Textarea id="description" value={formData.description || ""} onChange={handleChange} className="col-span-3" />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="price" className="text-right">Precio</Label>
              <Input id="price" type="number" value={formData.price ?? 0} onChange={handleChange} className="col-span-3" required />
            </div>
             <div className="grid grid-cols-4 items-start gap-4">
                <Label htmlFor="image-upload" className="text-right pt-2">Imagen</Label>
                <div className="col-span-3 flex items-center gap-4">
                     <div className="w-24 h-24 border rounded-md flex items-center justify-center bg-muted/50 overflow-hidden">
                        {formData.image ? (
                           <Image src={formData.image} alt="Vista previa" width={96} height={96} className="object-cover" unoptimized />
                        ) : (
                            <Package className="h-10 w-10 text-muted-foreground" />
                        )}
                     </div>
                     <Button asChild variant="outline">
                       <label htmlFor="image-upload" className="cursor-pointer">
                            <Upload className="mr-2 h-4 w-4" />
                            Cambiar Imagen
                            <input id="image-upload" type="file" className="sr-only" accept="image/*" onChange={handleImageUpload} />
                       </label>
                    </Button>
                </div>
            </div>
             <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="hint" className="text-right">AI Hint</Label>
              <Input id="hint" value={formData.hint || ""} onChange={handleChange} className="col-span-3" placeholder="Ej: motor oil, car service" />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit">Guardar Cambios</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
