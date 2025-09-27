'use client'
import { useEffect, useMemo, useState } from "react"
import { initializeApp, getApps, getApp } from "firebase/app"
import { getFirestore, collection, query, where, orderBy, getDocs } from "firebase/firestore"

type P = { id:string, nombre?:string, tipo?:string, viscosidad?:string, presentacion?:string, precio?:number, categoria?:string }

const cfg = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "",
}

function getDb() {
  const app = getApps().length ? getApp() : initializeApp(cfg)
  return getFirestore(app)
}

const precioDesc = (n?:number)=> !n||n<=0 ? 0 : Math.round(n*0.74*0.94*0.94) // -26% -6% -6%

export default function Page() {
  const db = useMemo(getDb, [])
  const [items,setItems] = useState<P[]>([])
  const [loading,setLoading] = useState(true)
  const [err,setErr] = useState<string|null>(null)

  useEffect(()=>{(async()=>{
    try{
      setLoading(true)
      let data: P[] = []

      // 1) Intento con índice: categoria == 'moto' + orderBy('nombre')
      try {
        const qMoto = query(collection(db,"productos"), where("categoria","==","moto"), orderBy("nombre"))
        const snap = await getDocs(qMoto)
        data = snap.docs.map(d=>({id:d.id, ...(d.data() as any)})) as P[]
      } catch (e:any) {
        // 2) Si falta índice, fallback sin orderBy (y ordenamos en el cliente)
        if (e?.code === 'failed-precondition') {
          const qMotoNoOrder = query(collection(db,"productos"), where("categoria","==","moto"))
          const snap2 = await getDocs(qMotoNoOrder)
          data = snap2.docs.map(d=>({id:d.id, ...(d.data() as any)})) as P[]
          data.sort((a,b)=> (a.nombre??'').localeCompare(b.nombre??''))
        } else {
          throw e
        }
      }

      // 3) Si no hay nada marcado como "moto", fallback por texto
      if (data.length === 0) {
        const qAll = query(collection(db,"productos"), orderBy("nombre"))
        const all = await getDocs(qAll)
        const allData = all.docs.map(d=>({id:d.id, ...(d.data() as any)})) as P[]
        data = allData.filter(p=>{
          const t = `${p.categoria??""} ${p.nombre??""} ${p.tipo??""}`.toLowerCase()
          return t.includes("moto") || t.includes("4t") || t.includes("2t")
        })
      }

      setItems(data)
    }catch(e:any){ setErr(e?.message||"No se pudo cargar Motos") }
    finally{ setLoading(false) }
  })()},[db])

  return (
    <main className="p-6 space-y-6">
      <h1 className="text-2xl font-semibold">Motos</h1>

      {Object.values(cfg).some(v=>!v) && (
        <div className="rounded-xl border p-3 text-sm">
          <b>Atención:</b> faltan variables <code>NEXT_PUBLIC_*</code> en <code>.env.local</code>.
        </div>
      )}

      {loading && <div>Cargando…</div>}
      {err && <div className="rounded-xl border p-3"><b>Error:</b> {err}</div>}

      {!loading && !err && (
        <div className="overflow-auto rounded-2xl border">
          <table className="min-w-full text-sm">
            <thead className="bg-muted/40">
              <tr>
                <th className="text-left p-3">Nombre</th>
                <th className="text-left p-3">Tipo</th>
                <th className="text-left p-3">Viscosidad</th>
                <th className="text-left p-3">Presentación</th>
                <th className="text-right p-3">Lista</th>
                <th className="text-right p-3">Con desc.</th>
              </tr>
            </thead>
            <tbody>
              {items.map(p=>(
                <tr key={p.id} className="border-t">
                  <td className="p-3">{p.nombre ?? "-"}</td>
                  <td className="p-3">{p.tipo ?? "-"}</td>
                  <td className="p-3">{p.viscosidad ?? "-"}</td>
                  <td className="p-3">{p.presentacion ?? "-"}</td>
                  <td className="p-3 text-right">
                    {typeof p.precio === "number" ? p.precio.toLocaleString("es-MX",{style:"currency",currency:"MXN"}) : "-"}
                  </td>
                  <td className="p-3 text-right">
                    {precioDesc(p.precio).toLocaleString("es-MX",{style:"currency",currency:"MXN"})}
                  </td>
                </tr>
              ))}
              {items.length===0 && (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-muted-foreground">
                    No hay productos de moto. Marca <code>categoria: "moto"</code> o usa 4T/2T en el nombre.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </main>
  )
}
