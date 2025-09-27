"use client";

import React from "react";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }, reset: () => void }) {
  console.error("🔴 GlobalError:", error?.message, error);
  return (
    <html>
      <body style={{ fontFamily: "system-ui, sans-serif", padding: 24 }}>
        <h1>⚠️ Error en la app</h1>
        <p style={{ whiteSpace: "pre-wrap" }}>
          {error?.message || "Ocurrió un error desconocido."}
        </p>
        {error?.stack ? (
          <>
            <h3>Stack trace</h3>
            <pre style={{ whiteSpace: "pre-wrap", background: "#f5f5f5", padding: 12, borderRadius: 8 }}>
              {error.stack}
            </pre>
          </>
        ) : null}
        <button onClick={() => reset()} style={{ padding: "8px 12px", marginTop: 12, borderRadius: 8 }}>
          Reintentar
        </button>
      </body>
    </html>
  );
}
