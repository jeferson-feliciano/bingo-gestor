import Link from "next/link";
import { Logo } from "@/components/logo";

export default function NaoEncontrado() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 p-6">
      <Logo />
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Página não encontrada</h1>
        <p className="mt-2 text-apagado">
          Se você chegou por um QR code ou link do bingo, ele pode ter sido trocado pelo gestor. Peça o link
          atualizado.
        </p>
      </div>
      <Link href="/" className="self-start font-semibold text-letra-b underline underline-offset-4">
        Ir para o início
      </Link>
    </main>
  );
}
