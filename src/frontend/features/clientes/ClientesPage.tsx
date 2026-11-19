"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatDate, formatDateTime } from "@/frontend/lib/format";

type Cliente = {
  id: number;
  nombre: string;
  telefono: string;
  direccion: string;
  indicaciones?: string | null;
  fechaNacimiento?: string | null;
  creadoEn?: string;
  actualizadoEn?: string;
};

export default function ClientesPage() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [seleccionado, setSeleccionado] = useState<Cliente | null>(null);
  const [loading, setLoading] = useState(false);

  async function cargar(query = "") {
    setLoading(true);
    const url = query.trim() ? `/api/clientes?q=${encodeURIComponent(query.trim())}` : "/api/clientes?all=1";
    const r = await fetch(url);
    if (r.status === 401) { router.push("/panel/login"); return; }
    const d = await r.json();
    const list: Cliente[] = d.clientes || (d.cliente ? [d.cliente] : []);
    setClientes(list);
    setSeleccionado((prev) => prev ? list.find(c => c.id === prev.id) || (list[0] || null) : (list[0] || null));
    setLoading(false);
  }

  useEffect(() => { cargar(""); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <main className="min-h-screen p-4 md:p-6">
      <div className="max-w-6xl mx-auto space-y-4">
        <header className="flex flex-wrap items-center justify-between gap-3 bg-panel border border-border rounded-xl p-4">
          <div>
            <h1 className="text-2xl font-bold text-accent">Base de datos de clientes</h1>
            <p className="text-sm text-neutral-400">Consulta y busca la información de los clientes registrados</p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Link href="/panel" className="border border-accent text-accent px-3 py-2 rounded-md hover:bg-accent hover:text-black">Panel</Link>
            <Link href="/panel/reportes" className="border border-border px-3 py-2 rounded-md hover:border-accent">Reportes</Link>
          </div>
        </header>

        <section className="bg-panel border border-border rounded-xl p-4 space-y-3">
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && cargar(q)}
              className="flex-1 rounded-md bg-black border border-border px-3 py-2 focus:outline-none focus:border-accent"
              placeholder="Buscar por nombre o número de celular"
            />
            <button onClick={() => cargar(q)} className="bg-accent text-black font-semibold px-4 py-2 rounded-md">Buscar</button>
            <button onClick={() => { setQ(""); cargar(""); }} className="border border-border px-4 py-2 rounded-md hover:border-accent">Ver todos</button>
          </div>
          {loading && <div className="text-sm text-neutral-400">Cargando...</div>}
        </section>

        <section className="grid md:grid-cols-2 gap-4">
          <div className="bg-panel border border-border rounded-xl p-4">
            <h2 className="font-semibold text-accent mb-3">Clientes {clientes.length ? `(${clientes.length})` : ""}</h2>
            <div className="max-h-[60vh] overflow-auto space-y-2">
              {clientes.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setSeleccionado(c)}
                  className={`w-full text-left p-3 rounded border ${seleccionado?.id === c.id ? "border-accent bg-black" : "border-border hover:border-accent"}`}
                >
                  <div className="font-medium">{c.nombre}</div>
                  <div className="text-sm text-neutral-400">{c.telefono}</div>
                  <div className="text-xs text-neutral-500 truncate">{c.direccion}</div>
                </button>
              ))}
              {!loading && clientes.length === 0 && <div className="text-sm text-neutral-500">No se encontraron clientes.</div>}
            </div>
          </div>

          <div className="bg-panel border border-border rounded-xl p-4">
            <h2 className="font-semibold text-accent mb-3">Información del cliente</h2>
            {seleccionado ? (
              <div className="space-y-3 text-sm">
                <div><span className="text-neutral-400">Nombre:</span> <span className="font-medium">{seleccionado.nombre}</span></div>
                <div><span className="text-neutral-400">Teléfono:</span> {seleccionado.telefono}</div>
                <div><span className="text-neutral-400">Fecha de nacimiento:</span> <span className="text-yellow-200">{formatDate(seleccionado.fechaNacimiento)}</span></div>
                <div><span className="text-neutral-400">Dirección:</span> {seleccionado.direccion}</div>
                <div><span className="text-neutral-400">Indicaciones:</span> {seleccionado.indicaciones || "-"}</div>
                <div className="border-t border-border pt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-neutral-400">
                  <div>Registrado: {formatDateTime(seleccionado.creadoEn)}</div>
                  <div>Actualizado: {formatDateTime(seleccionado.actualizadoEn)}</div>
                  <div>ID: {seleccionado.id}</div>
                </div>
              </div>
            ) : (
              <div className="text-sm text-neutral-500">Selecciona un cliente para ver toda su información.</div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
