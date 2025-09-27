"use client";


import React, { useState, useEffect } from "react";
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
import type { Customer } from "@/lib/types";
import { useToast } from "@/hooks/use-toast";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { User, Upload } from "lucide-react";

interface CustomerFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customer: Customer | null;
  onSave: (customer: Omit<Customer, 'id'>, id?:string) => void;
}

const getInitialFormData = (customer: Customer | null): Partial<Customer> => {
    if (customer) {
        return {
          name: customer.name || '',
          email: customer.email || '',
          phone: customer.phone || '',
          avatar: customer.avatar || `https://i.pravatar.cc/150?u=${customer.id}`,
          purchaseHistory: customer.purchaseHistory || [],
        };
    }
    return {
        name: '',
        email: '',
        phone: '',
        avatar: `https://i.pravatar.cc/150?u=new-${Date.now()}`,
        purchaseHistory: [],
    };
};

export function CustomerFormDialog({ open, onOpenChange, customer, onSave }: CustomerFormDialogProps) {
  const [formData, setFormData] = useState<Partial<Customer>>(getInitialFormData(customer));
  const { toast } = useToast();

  useEffect(() => {
    if (open) {
      setFormData(getInitialFormData(customer));
    }
  }, [customer, open]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { id, value } = e.target;
    setFormData((prev) => ({ ...prev, [id]: value }));
  };
  
  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      
      reader.onload = (event) => {
        const img = new window.Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 400;
          const MAX_HEIGHT = 400;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL(file.type);
          setFormData(prev => ({ ...prev, avatar: dataUrl }));
        };
        img.src = event.target?.result as string;
      };
      
      reader.readAsDataURL(file);
    }
  };


  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if(formData && formData.name && formData.email && formData.phone) {
      const customerToSave: Omit<Customer, 'id'> = {
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        avatar: formData.avatar || `https://i.pravatar.cc/150?u=${customer?.id || 'new'}`,
        purchaseHistory: formData.purchaseHistory || [],
      };
      
      onSave(customerToSave, customer?.id);
      onOpenChange(false);
    } else {
      toast({
        variant: "destructive",
        title: "Campos Incompletos",
        description: "Por favor, rellene todos los campos obligatorios.",
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[525px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{customer ? "Editar Cliente" : "Añadir Nuevo Cliente"}</DialogTitle>
            <DialogDescription>
              {customer ? "Actualiza la información del cliente." : "Rellena los detalles del nuevo cliente."}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
             <div className="grid grid-cols-4 items-center gap-4">
                <Label className="text-right">Avatar</Label>
                <div className="col-span-3 flex items-center gap-4">
                    <Avatar className="h-20 w-20">
                        {formData?.avatar ? (
                            <AvatarImage src={formData.avatar} />
                        ) : null}
                        <AvatarFallback><User className="h-10 w-10" /></AvatarFallback>
                    </Avatar>
                     <Button asChild variant="outline">
                       <label htmlFor="avatar-upload" className="cursor-pointer">
                            <Upload className="mr-2 h-4 w-4" />
                            Subir Imagen
                            <input id="avatar-upload" type="file" className="sr-only" accept="image/*" onChange={handleAvatarUpload} />
                       </label>
                    </Button>
                </div>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="name" className="text-right">Nombre</Label>
              <Input id="name" value={formData?.name || ""} onChange={handleChange} className="col-span-3" required />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="email" className="text-right">Email</Label>
              <Input id="email" type="email" value={formData?.email || ""} onChange={handleChange} className="col-span-3" required />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="phone" className="text-right">Teléfono</Label>
              <Input id="phone" value={formData?.phone || ""} onChange={handleChange} className="col-span-3" required />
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
