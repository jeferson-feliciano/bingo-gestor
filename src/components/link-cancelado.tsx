/** Mostrado quando o gestor gerou um link novo e este deixou de valer. */
export function LinkCancelado({ grande = false }: { grande?: boolean }) {
  return (
    <main className="flex min-h-dvh flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
      <p className={`${grande ? "text-[4vw]" : "text-2xl"} font-extrabold`}>Este link não vale mais</p>
      <p className={`${grande ? "text-[2vw]" : "text-base"} max-w-md opacity-75`}>
        O gestor gerou um link novo. Peça o QR code ou o link atualizado.
      </p>
    </main>
  );
}
