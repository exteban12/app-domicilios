"use client";

import { useState } from "react";
import { toDateInputValue } from "@/frontend/lib/format";

type Cliente = { id?: number; nombre: string; telefono: string; direccion: string; indicaciones?: string | null; fechaNacimiento?: string | null };

export default function RegistroPage() {
  const [step, setStep] = useState<"buscar" | "form" | "ok">("buscar");
  const [telefono, setTelefono] = useState("");
  const [form, setForm] = useState<Cliente>({ nombre: "", telefono: "", direccion: "", indicaciones: "", fechaNacimiento: "" });
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const waNumber = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "";
  const waText = encodeURIComponent(`Hola, soy ${form.nombre || ""}. Ya registré mis datos y quiero hacer un pedido.`);
  const waLink = `https://wa.me/${waNumber}?text=${waText}`;

  async function buscar(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setMsg(null);
    try {
      const res = await fetch(`/api/clientes?telefono=${encodeURIComponent(telefono.trim())}`);
      const data = await res.json();
      if (data.cliente) {
        setForm({ nombre: data.cliente.nombre, telefono: data.cliente.telefono, direccion: data.cliente.direccion, indicaciones: data.cliente.indicaciones || "", fechaNacimiento: toDateInputValue(data.cliente.fechaNacimiento) });
      } else {
        setForm({ nombre: "", telefono: telefono.trim(), direccion: "", indicaciones: "", fechaNacimiento: "" });
      }
      setStep("form");
    } catch {
      setMsg("No se pudo buscar. Intenta de nuevo.");
    } finally { setLoading(false); }
  }

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setMsg(null);
    try {
      const res = await fetch("/api/clientes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, crearPedido: true }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error");
      setForm({ ...form, nombre: data.cliente.nombre, telefono: data.cliente.telefono, direccion: data.cliente.direccion, indicaciones: data.cliente.indicaciones || "", fechaNacimiento: toDateInputValue(data.cliente.fechaNacimiento) });
      setStep("ok");
    } catch (err: unknown) {
      setMsg(err instanceof Error ? err.message : "Error al guardar");
    } finally { setLoading(false); }
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-5xl grid md:grid-cols-2 gap-4 items-start">
        <aside className="bg-panel border border-border rounded-xl p-5 md:sticky md:top-4 order-2 md:order-1">
          <h2 className="text-lg font-bold text-accent mb-2">Zonas y tarifas de domicilio</h2>
          <p className="text-sm text-neutral-400 mb-4">Consulta la cobertura y el valor del domicilio mientras registras tus datos.</p>
          <div className="space-y-4 text-sm">
            <div>
              <div className="font-semibold text-yellow-200 mb-1">$3.000</div>
              <p className="text-neutral-300">Florida, San Martín, Monte Carlos, San Markanda, Villa Sol.</p>
            </div>
            <div>
              <div className="font-semibold text-yellow-200 mb-1">$4.000</div>
              <p className="text-neutral-300">Sur, Giraldo, San Pablo, Nueva Colombia, Versalles, Belisario, El Prado, Cristo Prado.</p>
            </div>
            <div className="border-t border-border pt-3">
              <div className="font-semibold text-yellow-200 mb-1">Después de las 10:00 p. m.</div>
              <p className="text-neutral-300">$5.000</p>
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-border space-y-2">
            <p className="text-sm text-neutral-300">Domicilios en <span className="text-accent font-medium">Magangué, Bolívar</span>.</p>
            <div className="rounded-md overflow-hidden border border-border">
              <iframe
                title="Mapa de Magangué, Bolívar"
                src="https://www.openstreetmap.org/export/embed.html?bbox=-74.82%2C9.19%2C-74.69%2C9.30&layer=mapnik&marker=9.242%2C-74.7547"
                className="w-full h-48"
                loading="lazy"
                sandbox="allow-scripts allow-same-origin"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <a href="https://www.openstreetmap.org/?mlat=9.242&mlon=-74.7547#map=14/9.242/-74.7547" target="_blank" rel="noreferrer" className="inline-block text-sm border border-accent text-accent px-3 py-2 rounded-md hover:bg-accent hover:text-black">Ver mapa ampliado</a>
              <a href="https://www.google.com/maps/search/?api=1&query=Magangu%C3%A9%2C+Bol%C3%ADvar" target="_blank" rel="noreferrer" className="inline-block text-sm border border-border text-neutral-300 px-3 py-2 rounded-md hover:border-accent hover:text-accent">Abrir en Google Maps</a>
            </div>
            <p className="text-xs text-neutral-500">Mapa integrado con OpenStreetMap (sin clave ni tarjeta). Si necesitas selección de dirección/autocompletado avanzado, se puede integrar una solución adicional.</p>
          </div>
        </aside>

        <div className="w-full bg-panel border border-border rounded-xl p-6 shadow-lg order-1 md:order-2">
          <h1 className="text-2xl font-bold text-accent mb-1">Datos para domicilio</h1>
          <p className="text-sm text-neutral-400 mb-6">Registra o confirma tu información. Al guardar se generará tu solicitud y luego podrás escribir tu pedido por WhatsApp.</p>

          {step === "buscar" && (
            <form onSubmit={buscar} className="space-y-4">
              <div>
                <label className="block text-sm mb-1">Teléfono</label>
                <input value={telefono} onChange={e=>setTelefono(e.target.value)} required className="w-full rounded-md bg-black border border-border px-3 py-2 focus:outline-none focus:border-accent" placeholder="Ej: 3001234567" />
              </div>
              {msg && <p className="text-red-400 text-sm">{msg}</p>}
              <button disabled={loading} className="w-full bg-accent text-black font-semibold py-2 rounded-md hover:bg-accentDark disabled:opacity-50">{loading?"Buscando...":"Continuar"}</button>
            </form>
          )}

          {step === "form" && (
            <form onSubmit={guardar} className="space-y-4">
              <div>
                <label className="block text-sm mb-1">Nombre</label>
                <input value={form.nombre} onChange={e=>setForm({...form,nombre:e.target.value})} required className="w-full rounded-md bg-black border border-border px-3 py-2 focus:outline-none focus:border-accent" />
              </div>
              <div>
                <label className="block text-sm mb-1">Teléfono</label>
                <input value={form.telefono} onChange={e=>setForm({...form,telefono:e.target.value})} required className="w-full rounded-md bg-black border border-border px-3 py-2 focus:outline-none focus:border-accent" />
              </div>
              <div>
                <label className="block text-sm mb-1">Fecha de nacimiento</label>
                <input type="date" value={form.fechaNacimiento || ""} onChange={e=>setForm({...form,fechaNacimiento:e.target.value})} required className="w-full rounded-md bg-black border border-border px-3 py-2 focus:outline-none focus:border-accent" />
              </div>
              <div>
                <label className="block text-sm mb-1">Dirección</label>
                <input value={form.direccion} onChange={e=>setForm({...form,direccion:e.target.value})} required className="w-full rounded-md bg-black border border-border px-3 py-2 focus:outline-none focus:border-accent" />
              </div>
              <div>
                <label className="block text-sm mb-1">Indicaciones / referencias (opcional)</label>
                <textarea value={form.indicaciones||""} onChange={e=>setForm({...form,indicaciones:e.target.value})} className="w-full rounded-md bg-black border border-border px-3 py-2 focus:outline-none focus:border-accent" rows={3} />
              </div>
              {msg && <p className="text-red-400 text-sm">{msg}</p>}
              <div className="flex gap-2">
                <button type="button" onClick={()=>setStep("buscar")} className="flex-1 border border-border py-2 rounded-md hover:border-accent">Atrás</button>
                <button disabled={loading} className="flex-1 bg-accent text-black font-semibold py-2 rounded-md hover:bg-accentDark disabled:opacity-50">{loading?"Guardando...":"Guardar datos"}</button>
              </div>
            </form>
          )}

          {step === "ok" && (
            <div className="space-y-4 text-center">
              <div className="text-green-400 font-medium">Datos guardados y solicitud generada.</div>
              <p className="text-sm text-neutral-400">Tu solicitud ya fue enviada al restaurante. Ahora escribe tu pedido por WhatsApp para que lo confirmen.</p>
              <a href={waLink} target="_blank" rel="noreferrer" className="block w-full bg-accent text-black font-semibold py-3 rounded-md hover:bg-accentDark">Pedir por WhatsApp</a>
              <button onClick={()=>{setStep("buscar"); setTelefono(""); setMsg(null);}} className="text-sm text-neutral-400 underline">Registrar otro número</button>
              {!waNumber && <p className="text-xs text-amber-400">Configura NEXT_PUBLIC_WHATSAPP_NUMBER en .env para activar el enlace.</p>}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
