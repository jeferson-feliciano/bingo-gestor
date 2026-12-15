import { NextResponse, type NextRequest } from "next/server";
import { criarClienteServidor } from "@/lib/supabase/server";

/**
 * Volta do e-mail de "Esqueci minha senha": troca o código por uma sessão e segue para a página indicada.
 * O código só funciona no mesmo navegador que pediu o link (fluxo PKCE).
 */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const code = url.searchParams.get("code");
  const proximo = url.searchParams.get("proximo") ?? "/gestor";
  const destino = proximo.startsWith("/") && !proximo.startsWith("//") ? proximo : "/gestor";

  if (code) {
    const supabase = await criarClienteServidor();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(destino, url.origin));
    console.error("Falha ao confirmar o link de senha", error.message);
  }
  return NextResponse.redirect(new URL("/login/esqueci?erro=link", url.origin));
}
