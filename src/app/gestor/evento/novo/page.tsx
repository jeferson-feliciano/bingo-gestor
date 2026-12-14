import Link from "next/link";
import { cx } from "@/components/ui";
import { FormEvento } from "../form-evento";

export default function NovoEvento() {
  return (
    <main className="mx-auto w-full max-w-xl flex-1 p-4 sm:p-6">
      <Link href="/gestor" className="text-sm text-slate-500 hover:text-slate-900">
        ← Eventos
      </Link>
      <h1 className="mt-2 text-2xl font-bold">Novo evento</h1>
      <div className={`${cx.cartao} mt-4`}>
        <FormEvento />
      </div>
    </main>
  );
}
