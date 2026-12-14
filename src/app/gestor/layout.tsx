import Link from "next/link";
import { redirect } from "next/navigation";
import { criarClienteServidor } from "@/lib/supabase/server";

async function sair() {
  "use server";
  const db = await criarClienteServidor();
  await db.auth.signOut();
  redirect("/login");
}

export default function LayoutGestor({ children }: LayoutProps<"/gestor">) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <Link href="/gestor" className="text-lg font-black tracking-tight">
            Bingo <span className="text-emerald-600">Gestor</span>
          </Link>
          <form action={sair}>
            <button className="text-sm font-medium text-slate-500 hover:text-slate-900">Sair</button>
          </form>
        </div>
      </header>
      {children}
    </div>
  );
}
