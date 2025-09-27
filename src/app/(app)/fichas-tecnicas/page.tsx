"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import {
  Card, CardContent, CardHeader,
  CardTitle, CardDescription,
} from "@/components/ui/card";
import {
  Table, TableBody, TableCell,
  TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu, DropdownMenuContent,
  DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PlusCircle, MoreHorizontal, Download, Trash2, FileText, ExternalLink, Copy, Search } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { doc, deleteDoc as firestoreDeleteDoc, Timestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { getDocs, addOrUpdateDoc, getDocByField, collectionName } from "@/lib/firestore";
import type { TechnicalSheet, Product } from "@/lib/types";
import { TechnicalSheetDialog } from "./sheet-dialog";
import { Input } from "@/components/ui/input";

const COLLECTION_NAME = collectionName.technicalSheets;

// ---- utilidades de fecha seguras ----
function getTimeSafe(v: unknown): number {
  if (!v) return 0;
  // Firestore Timestamp
  if (v instanceof Timestamp) return v.toDate().getTime();
  if (typeof (v as any)?.toDate === "function") return (v as any).toDate().getTime();
  if (typeof (v as any)?.seconds === "number") return (v as any).seconds * 1000;
  if (typeof v === "string") {
    const t = Date.parse(v);
    return Number.isNaN(t) ? 0 : t;
  }
  if (v instanceof Date) return v.getTime();
  return 0;
}

function formatDateSafe(v: unknown): string {
  const t = getTimeSafe(v);
  if (!t) return "-";
  try {
    return format(new Date(t), "dd/MM/yyyy");
  } catch {
    return "-";
  }
}

const keyOf = (s: TechnicalSheet, idx: number) => {
  const raw = typeof s.id === "string" ? s.id.trim() : "";
  return raw !== "" ? raw : `fallback-${idx}`;
};

export default function FichasTecnicasPage() {
  const [sheets, setSheets] = useState<TechnicalSheet[]>([]);
  const [selectedSheet, setSelectedSheet] = useState<TechnicalSheet | null>(null);
  const [isDialogOpen, setDialogOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const { toast } = useToast();

  const safeSheets = useMemo(() => {
    const seen = new Set<string>();
    const out: TechnicalSheet[] = [];
    (sheets ?? []).forEach((s, idx) => {
      const k = keyOf(s, idx);
      if (!seen.has(k)) {
        seen.add(k);
        out.push(s);
      }
    });
    // ordena por createdAt robusto
    out.sort((a, b) => getTimeSafe(b.createdAt) - getTimeSafe(a.createdAt));
    return out;
  }, [sheets]);

  const filteredSheets = useMemo(() => {
    if (!searchTerm) return safeSheets;
    return safeSheets.filter((s) =>
      s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.productSku.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [searchTerm, safeSheets]);

  const fetchSheets = async () => {
    setIsLoading(true);
    try {
      const fetched = await getDocs<TechnicalSheet>(COLLECTION_NAME);
      setSheets(fetched);
    } catch (error) {
      console.error("Error fetching technical sheets:", error);
      toast({
        variant: "destructive",
        title: "Error al cargar fichas",
        description: "No se pudieron obtener los datos desde la base de datos.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSheets();
  }, []);

  const handleAdd = () => {
    setSelectedSheet(null);
    setDialogOpen(true);
  };

  const handleEdit = (sheet: TechnicalSheet) => {
    setSelectedSheet(sheet);
    setDialogOpen(true);
  };

  const handleDelete = async (sheet: TechnicalSheet) => {
    if (!sheet.id) {
      toast({ variant: "destructive", title: "Error", description: "ID de ficha inválido." });
      return;
    }
    try {
      // Borra la ficha
      const docRef = doc(db, COLLECTION_NAME, sheet.id);
      await firestoreDeleteDoc(docRef);

      // Desvincula del producto (si corresponde)
      const product = await getDocByField<Product>(collectionName.products, "sku", sheet.productSku);
      if (product && product.id) {
        const { id, ...productData } = product;
        delete (productData as any).technicalSheetUrl;
        delete (productData as any).technicalSheetName;
        await addOrUpdateDoc(collectionName.products, productData, id);
      }

      setSheets((prev) => prev.filter((s) => s.id !== sheet.id));
      toast({ title: "Ficha eliminada", description: "La ficha técnica ha sido eliminada." });
    } catch (error) {
      console.error("Error deleting sheet:", error);
      toast({ variant: "destructive", title: "Error al eliminar", description: "No se pudo eliminar la ficha." });
    }
  };

  const handleSave = async (sheetData: Omit<TechnicalSheet, "id">, id?: string) => {
    try {
      // Guarda ficha
      const savedSheet = await addOrUpdateDoc<TechnicalSheet>(COLLECTION_NAME, sheetData, id);

      // Vincula al producto (si existe)
      const product = await getDocByField<Product>(collectionName.products, "sku", sheetData.productSku);
      if (product && product.id) {
        const { id: productId, ...productData } = product;
        const updatedProduct = {
          ...productData,
          technicalSheetUrl: savedSheet.fileUrl,
          technicalSheetName: savedSheet.fileName,
        };
        await addOrUpdateDoc(collectionName.products, updatedProduct, productId);
        toast({
          title: "Ficha guardada y vinculada",
          description: `Vinculada al producto SKU: ${product.sku}`,
        });
      } else {
        toast({
          variant: "default",
          title: "Ficha guardada (no vinculada)",
          description: "No se encontró un producto con ese SKU.",
        });
      }

      await fetchSheets();
    } catch (error) {
      console.error("Error saving sheet:", error);
      toast({ variant: "destructive", title: "Error al guardar", description: "No se pudo guardar la ficha." });
    }
  };

  const handleDownload = (sheet: TechnicalSheet) => {
    const link = document.createElement("a");
    link.href = sheet.fileUrl;
    link.download = sheet.fileName || "ficha.pdf";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleOpen = (sheet: TechnicalSheet) => {
    window.open(sheet.fileUrl, "_blank", "noopener,noreferrer");
  };

  const handleCopy = async (sheet: TechnicalSheet) => {
    await navigator.clipboard.writeText(sheet.fileUrl);
    toast({ title: "Enlace copiado", description: "Se copió la URL de la ficha." });
  };

  // ---- UI ----
  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Fichas Técnicas</CardTitle>
              <CardDescription>Administra las fichas técnicas de tus productos.</CardDescription>
            </div>
            <Skeleton className="h-10 w-40" />
          </div>
        </CardHeader>
        <CardContent>
           <div className="relative mb-4">
              <Skeleton className="absolute left-2.5 top-2.5 h-4 w-4" />
              <Skeleton className="h-10 w-full pl-8" />
            </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead>SKU Producto</TableHead>
                <TableHead>Fecha</TableHead>
                <TableHead><span className="sr-only">Acciones</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[...Array(3)].map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-5 w-48" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-8" /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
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
              <CardTitle>Fichas Técnicas</CardTitle>
              <CardDescription>Administra las fichas técnicas de tus productos.</CardDescription>
            </div>
            <Button onClick={handleAdd}>
              <PlusCircle className="mr-2 h-4 w-4" />
              Añadir Ficha
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="relative mb-4">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Buscar por nombre o SKU..."
              className="pl-8"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="border rounded-md">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[100px] hidden sm:table-cell">
                    <FileText className="h-5 w-5" />
                  </TableHead>
                  <TableHead>Nombre de la Ficha</TableHead>
                  <TableHead>SKU del Producto</TableHead>
                  <TableHead className="hidden md:table-cell">Fecha de Creación</TableHead>
                  <TableHead><span className="sr-only">Acciones</span></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredSheets.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8">
                       {searchTerm ? `No se encontraron fichas para "${searchTerm}".` : "No hay fichas técnicas."}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredSheets.map((sheet, idx) => (
                    <TableRow key={keyOf(sheet, idx)}>
                      <TableCell className="hidden sm:table-cell">
                        <FileText className="w-6 h-6 text-muted-foreground" />
                      </TableCell>
                      <TableCell className="font-medium">{sheet.name}</TableCell>
                      <TableCell>{sheet.productSku}</TableCell>
                      <TableCell className="hidden md:table-cell">
                        {formatDateSafe(sheet.createdAt)}
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button size="icon" variant="ghost">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Acciones</DropdownMenuLabel>
                            <DropdownMenuItem onClick={() => handleOpen(sheet)}>
                              <ExternalLink className="mr-2 h-4 w-4" />
                              Ver aquí
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleDownload(sheet)}>
                              <Download className="mr-2 h-4 w-4" />
                              Descargar
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleCopy(sheet)}>
                              <Copy className="mr-2 h-4 w-4" />
                              Copiar enlace
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleEdit(sheet)}>
                              Editar
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleDelete(sheet)}
                              className="text-red-600"
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Eliminar
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <TechnicalSheetDialog
        open={isDialogOpen}
        onOpenChange={setDialogOpen}
        onSave={handleSave}
        sheet={selectedSheet}
      />
    </>
  );
}
