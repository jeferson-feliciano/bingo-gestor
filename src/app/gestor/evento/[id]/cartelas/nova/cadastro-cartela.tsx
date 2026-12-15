"use client";

import Link from "next/link";
import { useMemo, useRef, useState, useTransition } from "react";
import { EditorGrade } from "@/components/editor-grade";
import { QrParticipante } from "@/components/qr-participante";
import { cx } from "@/components/ui";
import { LAYOUTS, validarGrade, type Formato, type Grade } from "@/lib/engine";
import { lerCartela, salvarCartela, type ResultadoSalvar } from "../actions";

interface Participante {
  id: string;
  nome: string;
}

interface Props {
  eventId: string;
  formato: Formato;
  participantes: Participante[];
}

type Etapa = "foto" | "lendo" | "conferir" | "pronto";

function gradeVazia(formato: Formato): Grade {
  const { linhas, colunas } = LAYOUTS[formato.layout];
  return Array.from({ length: linhas }, () => Array.from({ length: colunas }, () => null));
}

/**
 * Reduz a foto no próprio celular (máx. 1600 px, JPEG) antes de enviar.
 * Vai como arquivo (Blob): um texto base64 longo é recusado pelas Server Actions.
 */
async function prepararFoto(arquivo: File): Promise<Blob> {
  const bitmap = await createImageBitmap(arquivo);
  const escala = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * escala);
  canvas.height = Math.round(bitmap.height * escala);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolver, rejeitar) =>
    canvas.toBlob((b) => (b ? resolver(b) : rejeitar(new Error("toBlob"))), "image/jpeg", 0.85),
  );
}

export function CadastroCartela({ eventId, formato, participantes: iniciais }: Props) {
  const [etapa, setEtapa] = useState<Etapa>("foto");
  const [previa, setPrevia] = useState<string | null>(null);
  const [grade, setGrade] = useState<Grade>(() => gradeVazia(formato));
  const [serial, setSerial] = useState("");
  const [nome, setNome] = useState("");
  const [fotoPath, setFotoPath] = useState<string | null>(null);
  const [leituraBruta, setLeituraBruta] = useState<unknown>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [resultado, setResultado] = useState<Extract<ResultadoSalvar, { ok: true }> | null>(null);
  const [participantes, setParticipantes] = useState(iniciais);
  const [salvando, iniciar] = useTransition();
  const entradaFoto = useRef<HTMLInputElement>(null);

  const problemas = useMemo(() => validarGrade(formato, grade), [formato, grade]);
  const vazias = grade.flat().filter((v) => v === null).length - (formato.layout === "75" ? (formato.centroLivre ? 1 : 0) : 12);
  const existente = participantes.find((p) => p.nome.toLowerCase() === nome.trim().toLowerCase());

  function recomecar() {
    setEtapa("foto");
    setPrevia(null);
    setGrade(gradeVazia(formato));
    setSerial("");
    setNome("");
    setFotoPath(null);
    setLeituraBruta(null);
    setAviso(null);
    setErro(null);
    setResultado(null);
  }

  async function aoEscolherFoto(arquivo: File | undefined) {
    if (!arquivo) return;
    setErro(null);
    setAviso(null);
    setEtapa("lendo");
    let foto: Blob;
    try {
      foto = await prepararFoto(arquivo);
    } catch {
      setErro("Não consegui abrir essa foto. Tente de novo.");
      setEtapa("foto");
      if (entradaFoto.current) entradaFoto.current.value = "";
      return;
    }
    setPrevia(URL.createObjectURL(foto));
    try {
      const dados = new FormData();
      dados.append("foto", foto, "cartela.jpg");
      const r = await lerCartela(eventId, dados);
      if (r.ok) {
        setGrade(r.grade);
        setSerial(r.serial ?? "");
        setFotoPath(r.fotoPath);
        setLeituraBruta(r.leituraBruta);
        setAviso(r.aviso);
      } else {
        if (r.grade) setGrade(r.grade);
        setFotoPath(r.fotoPath ?? null);
        setAviso(r.erro);
      }
      setEtapa("conferir");
    } catch {
      setErro("Não consegui enviar a foto. Confira a internet e tente de novo.");
      setEtapa("foto");
    } finally {
      if (entradaFoto.current) entradaFoto.current.value = "";
    }
  }

  function digitarManual() {
    setGrade(gradeVazia(formato));
    setPrevia(null);
    setAviso(null);
    setEtapa("conferir");
  }

  function salvar() {
    setErro(null);
    iniciar(async () => {
      const r = await salvarCartela(eventId, {
        grade,
        serial,
        nome,
        participanteId: existente?.id ?? null,
        fotoPath,
        leituraBruta,
      });
      if (!r.ok) {
        setErro(r.erro);
        return;
      }
      if (!existente) setParticipantes((ps) => [...ps, { id: r.participante.id, nome: r.participante.nome }]);
      setResultado(r);
      setEtapa("pronto");
    });
  }

  // ---------------------------------------------------------------------------

  if (etapa === "foto" || etapa === "lendo") {
    return (
      <div className={`${cx.painel} flex flex-col items-center gap-5 p-6 text-center sm:p-10`}>
        <input
          ref={entradaFoto}
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          onChange={(e) => aoEscolherFoto(e.target.files?.[0])}
          id="foto-cartela"
        />
        {etapa === "lendo" ? (
          <>
            <span className="h-14 w-14 animate-spin rounded-full border-4 border-traco border-t-letra-b" aria-hidden />
            <p className="text-lg font-bold">Lendo os números da cartela…</p>
            <p className="text-apagado">Leva alguns segundos.</p>
          </>
        ) : (
          <>
            <span className="flex h-20 w-20 items-center justify-center rounded-full bg-letra-b/10 text-letra-b">
              <svg width="38" height="38" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path
                  d="M3 8a2 2 0 0 1 2-2h2l1.5-2h7L17 6h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8Z"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                <circle cx="12" cy="13" r="4" stroke="currentColor" strokeWidth="2" />
              </svg>
            </span>
            <div>
              <p className="text-xl font-extrabold tracking-tight">Fotografe a cartela</p>
              <p className="mx-auto mt-1 max-w-sm text-apagado">
                De frente, com a cartela inteira na foto e boa luz. Você confere os números em seguida.
              </p>
            </div>
            <label htmlFor="foto-cartela" className={`${cx.botaoAzul} w-full max-w-xs cursor-pointer text-lg`}>
              Tirar foto
            </label>
            <button type="button" onClick={digitarManual} className="text-sm font-semibold text-apagado underline">
              Digitar os números sem foto
            </button>
            {erro && <p className={cx.erro}>{erro}</p>}
          </>
        )}
      </div>
    );
  }

  if (etapa === "pronto" && resultado) {
    return (
      <div className={`${cx.painel} flex flex-col items-center gap-5 p-6 text-center sm:p-10`}>
        <p className="rounded-full bg-letra-n/12 px-4 py-1.5 text-sm font-semibold text-letra-n">
          Cartela {resultado.codigo} salva
        </p>
        <p className="text-2xl font-extrabold tracking-tight">{resultado.participante.nome}</p>
        {resultado.cartelaDigital ? (
          <>
            <p className="max-w-sm text-apagado">
              Peça para a pessoa apontar a câmera do celular para o código. A cartela abre no celular dela.
            </p>
            <QrParticipante token={resultado.participante.token} />
          </>
        ) : (
          <p className="text-apagado">Pode entregar a cartela.</p>
        )}
        <button type="button" onClick={recomecar} className={`${cx.botao} w-full max-w-xs text-lg`}>
          Próxima cartela
        </button>
        <Link href={`/gestor/evento/${eventId}/cartelas`} className="text-sm font-semibold text-apagado underline">
          Ver todas as cartelas
        </Link>
      </div>
    );
  }

  // etapa "conferir"
  const podeSalvar = problemas.length === 0 && vazias <= 0 && nome.trim().length > 0 && !salvando;

  return (
    <div className="flex flex-col gap-5">
      {aviso && <p className="rounded-campo bg-letra-g/12 px-4 py-3 text-sm font-medium text-[#a86a00]">{aviso}</p>}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
        {previa && (
          <div className={`${cx.painel} overflow-hidden p-2`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={previa} alt="Foto da cartela" className="w-full rounded-[14px] object-contain" />
          </div>
        )}

        <div className={`${cx.painel} flex flex-col gap-4 p-4 sm:p-5 ${previa ? "" : "lg:col-span-2"}`}>
          <div>
            <h2 className="text-lg font-extrabold">Confira os números</h2>
            <p className="text-sm text-apagado">
              Compare com a cartela e corrija o que estiver diferente. Os campos em vermelho têm problema.
            </p>
          </div>
          <EditorGrade formato={formato} grade={grade} problemas={problemas} onChange={setGrade} />
          {problemas.length > 0 ? (
            <ul className="flex flex-col gap-1 text-sm text-letra-i">
              {[...new Set(problemas.map((p) => p.mensagem))].slice(0, 4).map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          ) : vazias > 0 ? (
            <p className="text-sm text-apagado">
              Faltam {vazias} {vazias === 1 ? "número" : "números"}.
            </p>
          ) : (
            <p className="text-sm font-semibold text-letra-n">Números conferidos.</p>
          )}
        </div>
      </div>

      <div className={`${cx.painel} flex flex-col gap-5 p-4 sm:p-5`}>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-[minmax(0,1fr)_200px]">
          <label className="flex flex-col gap-2">
            <span className={cx.rotulo}>De quem é esta cartela?</span>
            <input
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              list="lista-participantes"
              placeholder="Nome da pessoa"
              autoComplete="off"
              className={cx.campo}
            />
            <datalist id="lista-participantes">
              {participantes.map((p) => (
                <option key={p.id} value={p.nome} />
              ))}
            </datalist>
            <span className="text-sm text-apagado">
              {existente
                ? `${existente.nome} já tem cartela neste evento. Esta será adicionada a ela.`
                : nome.trim()
                  ? "Novo participante."
                  : "Se a pessoa já tem outra cartela, escolha o nome na lista."}
            </span>
          </label>
          <label className="flex flex-col gap-2">
            <span className={cx.rotulo}>Série (opcional)</span>
            <input
              value={serial}
              onChange={(e) => setSerial(e.target.value)}
              placeholder="Ex.: 004512"
              maxLength={60}
              className={cx.campo}
            />
          </label>
        </div>

        {erro && <p className={cx.erro}>{erro}</p>}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
          <button type="button" onClick={recomecar} className={cx.botaoSecundario}>
            Tirar outra foto
          </button>
          <button type="button" onClick={salvar} disabled={!podeSalvar} className={`${cx.botao} sm:min-w-56`}>
            {salvando ? "Salvando…" : "Salvar cartela"}
          </button>
        </div>
      </div>
    </div>
  );
}
