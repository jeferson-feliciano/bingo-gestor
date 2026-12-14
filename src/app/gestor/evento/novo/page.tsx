import Link from "next/link";
import { cx } from "@/components/ui";
import { FormEvento } from "../form-evento";

export default function NovoEvento() {
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-4 py-8 sm:px-6">
      <Link href="/gestor" className={cx.voltar}>
        Voltar para eventos
      </Link>
      <h1 className={`${cx.titulo} mt-2`}>Novo evento</h1>
      <p className="mt-1 text-apagado">Você cria as rodadas logo em seguida.</p>
      <div className={`${cx.painel} mt-6 p-5 sm:p-6`}>
        <FormEvento />
      </div>
    </main>
  );
}
