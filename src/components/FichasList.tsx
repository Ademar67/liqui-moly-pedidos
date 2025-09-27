"use client";

import { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import { collection, onSnapshot, orderBy, query, Timestamp } from "firebase/firestore";

type Ficha = {
  id: string;
  name: string;
  productId: string;
  url: string;
  size?: number;
  contentType?: string;
  createdAt?: Timestamp;
};

function formatDate(ts?: Timestamp) {
  if (!ts) return "-";
  const d = ts.toDate();
  return d.toLocaleDateString();
}

export default function FichasList() {
  const [rows, setRows] = useState<Ficha[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, "fichas-tecnicas"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(q, (snap) => {
      const data = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Ficha, "id">) }));
      setRows(data);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  if (loading) {
    return (
      <div className="p-6 text-sm text-gray-500">Cargando fichas…</div>
    );
  }

  if (!rows.length) {
    return (
      <div className="p-6 text-sm text-gray-500">Aún no hay fichas subidas.</div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-sm">
        <thead className="text-left text-gray-500 border-b">
          <tr>
            <th className="py-3 px-4">Nombre de la Ficha</th>
            <th className="py-3 px-4">SKU del Producto</th>
            <th className="py-3 px-4">Fecha de Creación</th>
            <th className="py-3 px-4">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-b last:border-0">
              <td className="py-3 px-4">{r.name || "—"}</td>
              <td className="py-3 px-4">{r.productId || "—"}</td>
              <td className="py-3 px-4">{formatDate(r.createdAt)}</td>
              <td className="py-3 px-4 flex gap-3">
                {/* Ver aquí (inline) */}
                <a href={r.url} target="_blank" rel="noreferrer" className="underline">Abrir</a>
                {/* Descargar */}
                <a href={r.url} download className="underline">Descargar</a>
                {/* Copiar enlace */}
                <button
                  className="underline"
                  onClick={async () => {
                    await navigator.clipboard.writeText(r.url);
                    alert("Enlace copiado");
                  }}
                >
                  Copiar enlace
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
