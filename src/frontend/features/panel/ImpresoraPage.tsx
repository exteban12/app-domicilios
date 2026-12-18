"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Config = {
  nombreNegocio: string;
  host: string | null;
  puerto: number;
  habilitada: boolean;
  anchoPapel: number;
};

const CONFIG_INICIAL: Config = {
  nombreNegocio: "LA MORDIDA",
  host: "",
  puerto: 9100,
  habilitada: false,
  anchoPapel: 80,
};

export default function ImpresoraPage() {
  const router = useRouter();
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [config, setConfig] = useState<Config>(CONFIG_INICIAL);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function init() {
      const auth = await fetch("/api/auth/me").then((r) => r.json());
      if (!active) return;
      setAuthed(auth.authed);
      if (!auth.authed) {
        router.push("/panel/login");
        return;
      }

      try {
        const res = await fetch("/api/impresora");
        const data = await res.json();
        if (res.ok && data.config) {
          setConfig({
            nombreNegocio: data.config.nombreNegocio ?? "LA MORDIDA",
            host: data.config.host ?? "",
            puerto: data.config.puerto ?? 9100,
            habilitada: Boolean(data.config.habilitada),
            anchoPapel: data.config.anchoPapel ?? 80,
          });
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    init();
    return () => {
      active = false;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    setError(null);
    try {
      const res = await fetch("/api/impresora", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...config,
          host: config.host?.trim() || null,
          puerto: Number(config.puerto),
          anchoPapel: Number(config.anchoPapel),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo guardar");
      setMsg("Configuración guardada.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar");
    } finally {
      setSaving(false);
    }
  }

  async function probar() {
    setTesting(true);
    setMsg(null);
    setError(null);
    try {
      const res = await fetch("/api/impresora/probar", { method: "POST" });
      const data = await res.json();
      if (data.enviado) setMsg(data.mensaje || "Prueba enviada a la impresora.");
      else setError(data.error || "No se pudo imprimir la prueba.");
    } catch {
      setError("No se pudo contactar con la impresora.");
    } finally {
      setTesting(false);
    }
  }

  if (authed === null || loading) return <main className="p-6">Cargando...</main>;
  if (!authed) return null;

  return (
    <main className="min-h-screen p-4 md:p-6">
      <div className="max-w-3xl mx-auto space-y-4">
        <header className="flex flex-wrap items-center justify-between gap-3 bg-panel border border-border rounded-xl p-4">
          <div>
            <h1 className="text-2xl font-bold text-accent">Impresora de recibos</h1>
            <p className="text-sm text-neutral-400">
              Configura la impresora POS de la red del restaurante.
            </p>
          </div>
          <div className="flex gap-2">
            <Link
              href="/panel"
              className="border border-accent text-accent px-3 py-2 rounded-md hover:bg-accent hover:text-black"
            >
              Volver al panel
            </Link>
          </div>
        </header>

        <section className="bg-panel border border-border rounded-xl p-5">
          <h2 className="font-semibold text-accent mb-2">Cómo conectarla</h2>
          <ol className="text-sm text-neutral-300 space-y-2 list-decimal list-inside">
            <li>Conecta la impresora a la misma red/WiFi del restaurante.</li>
            <li>
              Averigua su IP (por ejemplo <span className="text-accent">192.168.1.50</span>). En
              muchas impresoras se imprime un ticket de prueba al encenderla o se ve en su pantalla.
            </li>
            <li>
              El puerto habitual de impresión directa es <span className="text-accent">9100</span>.
              Si el técnico te dio otro, cámbialo aquí.
            </li>
            <li>Guarda y usa “Probar impresión”.</li>
          </ol>
          <p className="text-xs text-neutral-500 mt-3">
            Si la impresora no está habilitada o falla la conexión, el botón “Imprimir recibo” del
            panel abrirá el recibo en el navegador para imprimirlo desde el computador.
          </p>
        </section>

        <form onSubmit={guardar} className="bg-panel border border-border rounded-xl p-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-sm mb-1">Nombre del negocio (cabecera del recibo)</label>
              <input
                value={config.nombreNegocio}
                onChange={(e) => setConfig({ ...config, nombreNegocio: e.target.value })}
                required
                className="w-full rounded-md bg-black border border-border px-3 py-2 focus:outline-none focus:border-accent"
              />
            </div>
            <div>
              <label className="block text-sm mb-1">IP o host de la impresora</label>
              <input
                value={config.host ?? ""}
                onChange={(e) => setConfig({ ...config, host: e.target.value })}
                placeholder="Ej: 192.168.1.50"
                className="w-full rounded-md bg-black border border-border px-3 py-2 focus:outline-none focus:border-accent"
              />
            </div>
            <div>
              <label className="block text-sm mb-1">Puerto</label>
              <input
                type="number"
                min={1}
                max={65535}
                value={config.puerto}
                onChange={(e) => setConfig({ ...config, puerto: Number(e.target.value) })}
                className="w-full rounded-md bg-black border border-border px-3 py-2 focus:outline-none focus:border-accent"
              />
            </div>
            <div>
              <label className="block text-sm mb-1">Ancho del papel</label>
              <select
                value={config.anchoPapel}
                onChange={(e) => setConfig({ ...config, anchoPapel: Number(e.target.value) })}
                className="w-full rounded-md bg-black border border-border px-3 py-2 focus:outline-none focus:border-accent"
              >
                <option value={80}>80 mm (48 caracteres)</option>
                <option value={58}>58 mm (32 caracteres)</option>
              </select>
            </div>
            <label className="flex items-center gap-3 self-end pb-2 cursor-pointer">
              <input
                type="checkbox"
                checked={config.habilitada}
                onChange={(e) => setConfig({ ...config, habilitada: e.target.checked })}
                className="h-5 w-5 accent-yellow-400"
              />
              <span className="text-sm">Impresora habilitada</span>
            </label>
          </div>

          {msg && <p className="text-green-400 text-sm">{msg}</p>}
          {error && <p className="text-red-400 text-sm">{error}</p>}

          <div className="flex flex-wrap gap-2">
            <button
              disabled={saving}
              className="bg-accent text-black font-semibold px-4 py-2 rounded-md hover:bg-accentDark disabled:opacity-50"
            >
              {saving ? "Guardando..." : "Guardar configuración"}
            </button>
            <button
              type="button"
              onClick={probar}
              disabled={testing}
              className="border border-accent text-accent px-4 py-2 rounded-md hover:bg-accent hover:text-black disabled:opacity-50"
            >
              {testing ? "Probando..." : "Probar impresión"}
            </button>
          </div>
        </form>

        <section className="bg-panel border border-border rounded-xl p-5">
          <h2 className="font-semibold text-accent mb-2">Estado actual</h2>
          <div className="text-sm text-neutral-300 space-y-1">
            <div>
              Impresora:{" "}
              {config.habilitada ? (
                <span className="text-green-400">habilitada</span>
              ) : (
                <span className="text-neutral-500">deshabilitada</span>
              )}
            </div>
            <div>
              Destino:{" "}
              <span className="text-accent">
                {config.host?.trim() ? `${config.host}:${config.puerto}` : "sin configurar"}
              </span>
            </div>
            <div>Papel: {config.anchoPapel} mm</div>
          </div>
        </section>
      </div>
    </main>
  );
}
