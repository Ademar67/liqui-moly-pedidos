"use client";


import React, { useState, useCallback, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import type { TechnicalSheet } from '@/lib/types';
import { UploadCloud, File, X } from 'lucide-react';

interface TechnicalSheetDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (sheetData: Omit<TechnicalSheet, 'id'>, id?: string) => void;
  sheet: TechnicalSheet | null;
}

const MAX_FILE_SIZE = 1048487; // Approx 1MB limit

const getInitialFormData = (sheet: TechnicalSheet | null) => ({
  productSku: sheet?.productSku || '',
  name: sheet?.name || '',
  fileName: sheet?.fileName || null,
  fileUrl: sheet?.fileUrl || null,
});


export function TechnicalSheetDialog({
  open,
  onOpenChange,
  onSave,
  sheet,
}: TechnicalSheetDialogProps) {
  const [formData, setFormData] = useState(getInitialFormData(sheet));
  const [file, setFile] = useState<File | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (open) {
      setFormData(getInitialFormData(sheet));
      setFile(null); // Reset file on open
    }
  }, [sheet, open]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { id, value } = e.target;
    setFormData(prev => ({ ...prev, [id]: value }));
  };
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];

      if (selectedFile.size > MAX_FILE_SIZE) {
        toast({
            variant: "destructive",
            title: "Archivo demasiado grande",
            description: `El archivo supera el límite de 1MB. Por favor, selecciona un archivo más pequeño.`,
        });
        return;
      }

      setFile(selectedFile);
      
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({
          ...prev,
          name: prev.name || selectedFile.name.replace(/\.[^/.]+$/, ''),
          fileName: selectedFile.name,
          fileUrl: reader.result as string
        }));
      };
      reader.readAsDataURL(selectedFile);
    }
  };
  
  const handleRemoveFile = () => {
    setFile(null);
    setFormData(prev => ({ ...prev, fileName: null, fileUrl: null }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.productSku || !formData.fileUrl) {
      toast({
        variant: 'destructive',
        title: 'Campos incompletos',
        description: 'Por favor, proporciona un SKU, un nombre y selecciona un archivo.',
      });
      return;
    }

    setIsSaving(true);
    
    try {
        const fileToUse = file || { name: sheet?.fileName, type: sheet?.fileType };
        
        if (!fileToUse.name || !fileToUse.type) {
          throw new Error("Información de archivo inválida.");
        }

        const sheetData: Omit<TechnicalSheet, 'id'> = {
          productSku: formData.productSku,
          name: formData.name,
          fileName: fileToUse.name,
          fileType: fileToUse.type,
          fileUrl: formData.fileUrl, // Already a data URI
          createdAt: sheet?.createdAt || new Date().toISOString(),
        };

        onSave(sheetData, sheet?.id);
        onOpenChange(false);
    } catch (error) {
       console.error("Error procesando el archivo:", error);
       toast({
         variant: 'destructive',
         title: 'Error al procesar archivo',
         description: 'No se pudo procesar el archivo seleccionado.',
       });
    } finally {
        setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{sheet ? 'Editar' : 'Añadir Nueva'} Ficha Técnica</DialogTitle>
          <DialogDescription>
            {sheet ? 'Actualiza los detalles y el archivo si es necesario.' : 'Asocia una ficha técnica a un producto mediante su SKU.'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="grid gap-6 py-4">
          <div className="grid gap-2">
            <Label htmlFor="productSku">SKU del Producto</Label>
            <Input
              id="productSku"
              value={formData.productSku}
              onChange={handleChange}
              placeholder="SKU del producto al que pertenece"
              required
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="name">Nombre de la Ficha</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Ej: Ficha Técnica CeraTec"
              required
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="sheet-file">Archivo (máx 1MB)</Label>
             <div className="relative flex flex-col items-center justify-center w-full h-48 border-2 border-dashed rounded-lg cursor-pointer bg-muted/50 hover:bg-muted/80">
                {formData.fileUrl ? (
                    <div className="text-center p-4">
                        <File className="mx-auto h-10 w-10 text-primary"/>
                        <p className="mt-2 font-semibold truncate max-w-xs">{formData.fileName}</p>
                        {file?.size && <p className="text-xs text-muted-foreground">{(file.size / 1024).toFixed(2)} KB</p>}
                        <Button variant="ghost" size="icon" className="absolute top-2 right-2 h-7 w-7" onClick={handleRemoveFile}>
                            <X className="h-4 w-4"/>
                            <span className="sr-only">Quitar archivo</span>
                        </Button>
                    </div>
                ) : (
                    <div className="text-center">
                         <UploadCloud className="mx-auto h-10 w-10 text-muted-foreground" />
                         <p className="mt-2 text-sm text-muted-foreground">
                            <span className="font-semibold">Haz clic para subir</span> o arrastra y suelta
                        </p>
                        <p className="text-xs text-muted-foreground">PDF, PNG, JPG (máx 1MB)</p>
                    </div>
                )}
                <Input 
                    id="sheet-file" 
                    type="file" 
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" 
                    onChange={handleFileChange}
                    accept=".pdf, image/png, image/jpeg"
                />
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? 'Guardando...' : 'Guardar Ficha'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
