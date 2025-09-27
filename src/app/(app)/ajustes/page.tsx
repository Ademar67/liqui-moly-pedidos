"use client";


import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { getDocs } from "@/lib/firestore";
import { useToast } from "@/hooks/use-toast";

const collectionsToExport: { name: string, id: 'products' | 'customers' | 'orders' }[] = [
    { name: "Clientes", id: 'customers' },
    { name: "Artículos (Productos, Aceites, etc.)", id: 'products' },
    { name: "Pedidos", id: 'orders' },
]

export default function AjustesPage() {
    const { toast } = useToast();
    const [loading, setLoading] = useState<string | null>(null);

    const handleExport = async (collectionId: 'products' | 'customers' | 'orders', collectionDisplayName: string) => {
        setLoading(collectionId);
        try {
            const data = await getDocs<any>(collectionId);
            
            if (data.length === 0) {
                toast({
                    variant: "default",
                    title: "No hay datos para exportar",
                    description: `La colección "${collectionDisplayName}" está vacía.`,
                });
                return;
            }

            const jsonString = JSON.stringify(data, null, 2);
            const blob = new Blob([jsonString], { type: "application/json" });
            const url = URL.createObjectURL(blob);
            
            const a = document.createElement("a");
            a.href = url;
            const date = new Date().toISOString().slice(0, 10);
            a.download = `respaldo_${collectionId}_${date}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            toast({
                title: "Exportación Exitosa",
                description: `Los datos de "${collectionDisplayName}" se han descargado.`,
            });

        } catch (error) {
            console.error(`Error exporting ${collectionId}:`, error);
            toast({
                variant: "destructive",
                title: "Error de Exportación",
                description: `No se pudieron exportar los datos de "${collectionDisplayName}".`,
            });
        } finally {
            setLoading(null);
        }
    };


    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>Respaldar Información</CardTitle>
                    <CardDescription>
                        Crea copias de seguridad de los datos de tu aplicación. 
                        Los datos se descargarán como un archivo JSON en tu computadora.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {collectionsToExport.map((collection) => (
                             <div key={collection.id} className="border p-4 rounded-lg flex items-center justify-between">
                                <div>
                                    <h3 className="font-semibold">{collection.name}</h3>
                                    <p className="text-sm text-muted-foreground">Exportar datos de {collection.name.toLowerCase()}.</p>
                                </div>
                                <Button 
                                    size="sm" 
                                    variant="outline"
                                    onClick={() => handleExport(collection.id, collection.name)}
                                    disabled={loading === collection.id}
                                >
                                    <Download className="mr-2 h-4 w-4" />
                                    {loading === collection.id ? 'Exportando...' : 'Exportar'}
                                </Button>
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}
