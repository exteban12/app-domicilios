"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError(null);
    const res = await fetch("/api/auth/login", { method: "POST", headers: {"Content-Type":"application/json"}, body: JSON.stringify({ password }) });
    const data = await res.json().catch(()=>({}));
    if (!res.ok) { setError(data.error || "Error"); setLoading(false); return; }
    router.push("/panel");
    router.refresh();
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <form onSubmit={submit} className="w-full max-w-sm bg-panel border border-border rounded-xl p-6 space-y-4">
        <h1 className="text-2xl font-bold text-accent">Panel del restaurante</h1>
        <div>
          <label className="block text-sm mb-1">Contraseña</label>
          <input type="password" value={password} onChange={e=>setPassword(e.target.value)} required autoComplete="current-password" className="w-full rounded-md bg-black border border-border px-3 py-2 focus:outline-none focus:border-accent" />
        </div>
        {error && <p className="text-red-400 text-sm">{error}</p>}
        <button disabled={loading} className="w-full bg-accent text-black font-semibold py-2 rounded-md hover:bg-accentDark disabled:opacity-50">{loading?"Ingresando...":"Ingresar"}</button>
        <p className="text-xs text-neutral-500">Acceso exclusivo del personal del restaurante.</p>
      </form>
    </main>
  );
}
