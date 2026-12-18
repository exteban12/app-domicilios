"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import PublicHeader from "@/frontend/components/PublicHeader";
import { calcularCostoDomicilio } from "@/shared/domicilio-tarifas";
import { formatCOP } from "@/shared/menu";

type Formulario = {
  nombre: string;
  telefono: string;
  direccion: string;
  indicaciones: string;
  fechaNacimiento: string;
  password: string;
  confirmar: string;
};

const FORM_INICIAL: Formulario = {
  nombre: "",
  telefono: "",
  direccion: "",
  indicaciones: "",
  fechaNacimiento: "",
  password: "",
  confirmar: "",
};

export default function RegistroPage() {
  const [form, setForm] = useState<Formulario>(FORM_INICIAL);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cuentaExiste, setCuentaExiste] = useState(false);
  const [listo, setListo] = useState(false);

  const costoPreview = useMemo(
    () =>
      calcularCostoDomicilio({
        direccion: form.direccion,
        indicaciones: form.indicaciones,
      }),
    [form.direccion, form.indicaciones],
  );

  function campo<K extends keyof Formulario>(key: K, value: Formulario[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function registrar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setCuentaExiste(false);

    if (form.password.length < 6) {
      setError("La contraseña debe tener al menos 6 caracteres.");
      return;
    }
    if (form.password !== form.confirmar) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/cliente/registro", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: form.nombre.trim(),
          telefono: form.telefono.trim(),
          direccion: form.direccion.trim(),
          indicaciones: form.indicaciones.trim() || null,
          fechaNacimiento: form.fechaNacimiento,
          password: form.password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.code === "CUENTA_EXISTE") setCuentaExiste(true);
        throw new Error(data.error || "No se pudo crear la cuenta");
      }
      setListo(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo crear la cuenta");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen">
      <PublicHeader />
      <main className="p-4 py-10">
        <div className="max-w-5xl mx-auto grid md:grid-cols-2 gap-4 items-start">
          <aside className="bg-panel/95 border border-border rounded-xl p-5 md:sticky md:top-20 order-2 md:order-1">
            <h2 className="text-lg font-bold text-accent mb-2">Zonas y tarifas de domicilio</h2>
            <p className="text-sm text-neutral-400 mb-4">
              Consulta la cobertura y el valor del domicilio en Magangué. El costo se calcula
              automáticamente según tu barrio y se suma al total del pedido.
            </p>
            <div className="space-y-4 text-sm">
              <div>
                <div className="font-semibold text-yellow-200 mb-1">$3.000</div>
                <p className="text-neutral-300">
                  Florida, San Martín, Monte Carlos, San Markanda, Villa Sol.
                </p>
              </div>
              <div>
                <div className="font-semibold text-yellow-200 mb-1">$4.000</div>
                <p className="text-neutral-300">
                  Sur, Giraldo, San Pablo, Nueva Colombia, Versalles, Belisario, El Prado, Cristo
                  Prado.
                </p>
              </div>
              <div className="border-t border-border pt-3">
                <div className="font-semibold text-yellow-200 mb-1">Después de las 10:00 p. m.</div>
                <p className="text-neutral-300">$5.000</p>
              </div>
            </div>
            <div className="mt-4 pt-4 border-t border-border space-y-2">
              <p className="text-sm text-neutral-300">
                Domicilios en <span className="text-accent font-medium">Magangué, Bolívar</span>.
              </p>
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
              <a
                href="https://www.google.com/maps/search/?api=1&query=Magangu%C3%A9%2C+Bol%C3%ADvar"
                target="_blank"
                rel="noreferrer"
                className="inline-block text-sm border border-border text-neutral-300 px-3 py-2 rounded-md hover:border-accent hover:text-accent"
              >
                Abrir en Google Maps
              </a>
            </div>
          </aside>

          <div className="w-full bg-panel/95 border border-border rounded-xl p-6 shadow-lg order-1 md:order-2">
            {listo ? (
              <div className="space-y-4 text-center py-6">
                <div className="text-green-400 text-lg font-semibold">¡Cuenta creada!</div>
                <p className="text-sm text-neutral-300">
                  Ya puedes iniciar sesión con tu teléfono y la contraseña que acabas de crear para
                  armar tu pedido.
                </p>
                <Link
                  href="/ingresar"
                  className="block w-full bg-accent text-black font-bold py-3 rounded-md hover:bg-accentDark"
                >
                  Iniciar sesión
                </Link>
                <Link href="/menu" className="block text-sm text-neutral-300 underline">
                  Ver el menú mientras tanto
                </Link>
              </div>
            ) : (
              <>
                <h1 className="text-2xl font-bold text-accent mb-1">Crear mi cuenta</h1>
                <p className="text-sm text-neutral-400 mb-6">
                  Registra tus datos una sola vez. Tu número de teléfono será tu usuario y la
                  contraseña la eliges tú.
                </p>

                <form onSubmit={registrar} className="space-y-4">
                  <div>
                    <label className="block text-sm mb-1">Nombre completo</label>
                    <input
                      value={form.nombre}
                      onChange={(e) => campo("nombre", e.target.value)}
                      required
                      className="w-full rounded-md bg-black border border-border px-3 py-2 focus:outline-none focus:border-accent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm mb-1">Teléfono</label>
                    <input
                      value={form.telefono}
                      onChange={(e) => campo("telefono", e.target.value)}
                      required
                      inputMode="tel"
                      className="w-full rounded-md bg-black border border-border px-3 py-2 focus:outline-none focus:border-accent"
                      placeholder="Ej: 3001234567"
                    />
                  </div>
                  <div>
                    <label className="block text-sm mb-1">Fecha de nacimiento</label>
                    <input
                      type="date"
                      value={form.fechaNacimiento}
                      onChange={(e) => campo("fechaNacimiento", e.target.value)}
                      required
                      className="w-full rounded-md bg-black border border-border px-3 py-2 focus:outline-none focus:border-accent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm mb-1">Dirección de entrega</label>
                    <input
                      value={form.direccion}
                      onChange={(e) => campo("direccion", e.target.value)}
                      required
                      className="w-full rounded-md bg-black border border-border px-3 py-2 focus:outline-none focus:border-accent"
                      placeholder="Barrio, calle, número de casa"
                    />
                  </div>
                  <div>
                    <label className="block text-sm mb-1">
                      Indicaciones / referencias (opcional)
                    </label>
                    <textarea
                      value={form.indicaciones}
                      onChange={(e) => campo("indicaciones", e.target.value)}
                      className="w-full rounded-md bg-black border border-border px-3 py-2 focus:outline-none focus:border-accent"
                      rows={2}
                      placeholder="Ej: Barrio Sur, casa esquinera de rejas blancas"
                    />
                    {form.direccion.trim() && (
                      <p className="mt-1.5 text-xs text-neutral-400">
                        {costoPreview.barrio ? (
                          <>
                            Barrio detectado:{" "}
                            <span className="font-medium text-accent">{costoPreview.barrio}</span>{" "}
                            · Domicilio:{" "}
                            <span className="font-medium text-accent">
                              {formatCOP(costoPreview.tarifa)}
                            </span>
                            {costoPreview.nocturna ? " (tarifa nocturna)" : ""}
                          </>
                        ) : (
                          <>
                            No identificamos el barrio. Se aplicará la tarifa general de{" "}
                            {formatCOP(costoPreview.tarifa)}
                            {costoPreview.nocturna ? " (nocturna)" : ""}; incluye el barrio para
                            calcularla automáticamente.
                          </>
                        )}
                      </p>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm mb-1">Contraseña</label>
                      <input
                        type="password"
                        value={form.password}
                        onChange={(e) => campo("password", e.target.value)}
                        required
                        minLength={6}
                        className="w-full rounded-md bg-black border border-border px-3 py-2 focus:outline-none focus:border-accent"
                        placeholder="Mínimo 6"
                      />
                    </div>
                    <div>
                      <label className="block text-sm mb-1">Repetir contraseña</label>
                      <input
                        type="password"
                        value={form.confirmar}
                        onChange={(e) => campo("confirmar", e.target.value)}
                        required
                        minLength={6}
                        className="w-full rounded-md bg-black border border-border px-3 py-2 focus:outline-none focus:border-accent"
                      />
                    </div>
                  </div>

                  {error && <p className="text-red-400 text-sm">{error}</p>}
                  {cuentaExiste && (
                    <p className="text-sm text-amber-300">
                      <Link href="/ingresar" className="underline">
                        Ir a iniciar sesión
                      </Link>
                    </p>
                  )}

                  <button
                    disabled={loading}
                    className="w-full bg-accent text-black font-semibold py-3 rounded-md hover:bg-accentDark disabled:opacity-50"
                  >
                    {loading ? "Creando cuenta..." : "Crear cuenta"}
                  </button>
                </form>

                <p className="text-sm text-neutral-400 mt-6">
                  ¿Ya tienes cuenta?{" "}
                  <Link href="/ingresar" className="text-accent underline">
                    Inicia sesión
                  </Link>
                </p>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
