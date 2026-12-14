import Link from "next/link";

export default function Inicio() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 p-6">
      <div>
        <h1 className="text-3xl font-bold">Bingo Gestor</h1>
        <p className="mt-2 text-slate-600">
          Sorteio, cartelas, ranking e TV de acompanhamento em tempo real.
        </p>
      </div>
      <Link
        href="/login"
        className="rounded-xl bg-slate-900 px-5 py-4 text-center text-lg font-semibold text-white"
      >
        Entrar como gestor
      </Link>
    </main>
  );
}
