"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import PublicHeader from "@/frontend/components/PublicHeader";

export default function IngresarPage() {
  const router = useRouter();

  const [telefono, setTelefono] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sinPassword, setSinPassword] = useState(false);

  async function ingresar(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSinPassword(false);
    try {
      const res = await fetch("/api/cliente/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ telefono: telefono.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.code === "SIN_PASSWORD") setSinPassword(true);
        throw new Error(data.error || "No se pudo iniciar sesión");
      }
      router.push("/menu");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo iniciar sesión");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen">
      <PublicHeader />
      <main className="flex items-center justify-center p-4 py-12">
        <div className="w-full max-w-md bg-panel/95 border border-border rounded-xl p-6 shadow-lg">
          <h1 className="text-2xl font-bold text-accent mb-1">Iniciar sesión</h1>
          <p className="text-sm text-neutral-400 mb-6">
            Ingresa con tu número de teléfono y la contraseña que creaste.
          </p>

          <form onSubmit={ingresar} className="space-y-4">
            <div>
              <label className="block text-sm mb-1">Teléfono</label>
              <input
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                required
                inputMode="tel"
                className="w-full rounded-md bg-black border border-border px-3 py-2 focus:outline-none focus:border-accent"
                placeholder="Ej: 3001234567"
              />
            </div>
            <div>
              <label className="block text-sm mb-1">Contraseña</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full rounded-md bg-black border border-border px-3 py-2 focus:outline-none focus:border-accent"
                placeholder="Tu contraseña"
              />
            </div>
            {error && <p className="text-red-400 text-sm">{error}</p>}
            {sinPassword && (
              <p className="text-sm text-amber-300">
                <Link href="/registro" className="underline">
                  Completa tu registro
                </Link>{" "}
                para crear tu contraseña.
              </p>
            )}
            <button
              disabled={loading}
              className="w-full bg-accent text-black font-semibold py-2 rounded-md hover:bg-accentDark disabled:opacity-50"
            >
              {loading ? "Ingresando..." : "Ingresar"}
            </button>
          </form>

          <p className="text-sm text-neutral-400 mt-6">
            ¿Aún no tienes cuenta?{" "}
            <Link href="/registro" className="text-accent underline">
              Crear una cuenta
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
