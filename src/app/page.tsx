import Link from "next/link";
import { Logo } from "@/components/logo";
import { cx } from "@/components/ui";

export default function Inicio() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-8 p-6">
      <Logo tamanho="grande" />
      <p className="text-lg text-apagado">
        Sorteie, acompanhe as cartelas e mostre cada número na TV em tempo real.
      </p>
      <Link href="/login" className={`${cx.botao} w-full text-lg`}>
        Entrar como gestor
      </Link>
    </main>
  );
}
