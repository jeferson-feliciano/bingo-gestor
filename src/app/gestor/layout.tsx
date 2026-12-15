import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/logo";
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
      <header className="sticky top-0 z-10 print:hidden border-b-[1.5px] border-traco bg-papel/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/gestor" aria-label="Início">
            <Logo nomeSoEmTelaGrande />
          </Link>
          <nav className="flex items-center gap-0.5 sm:gap-1">
            <Link
              href="/gestor"
              className="min-h-10 rounded-campo px-2 py-2.5 text-sm sm:px-3 font-medium text-apagado hover:bg-nevoa hover:text-tinta"
            >
              Eventos
            </Link>
            <Link
              href="/gestor/equipe"
              className="min-h-10 rounded-campo px-2 py-2.5 text-sm sm:px-3 font-medium text-apagado hover:bg-nevoa hover:text-tinta"
            >
              Equipe
            </Link>
            <Link
              href="/gestor/conta"
              className="min-h-10 rounded-campo px-2 py-2.5 text-sm sm:px-3 font-medium text-apagado hover:bg-nevoa hover:text-tinta"
            >
              Conta
            </Link>
            <form action={sair}>
              <button className="min-h-10 rounded-campo px-2 text-sm sm:px-3 font-medium text-apagado hover:bg-nevoa hover:text-tinta">
                Sair
              </button>
            </form>
          </nav>
        </div>
      </header>
      {children}
    </div>
  );
}
