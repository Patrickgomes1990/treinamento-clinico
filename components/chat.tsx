"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type ReactNode,
} from "react";
import { abrirModulo, enviarProva, perguntarAoMaterial } from "@/lib/training/actions";
import type { ItemTrilha, ModuloPublico, Resultado } from "@/lib/training/types";
import {
  ativacaoDoUsuario,
  criarReconhecedor,
  falarEmVoz,
  interpretarAlternativa,
  interpretarComando,
  pararFala,
  reconhecimentoSuportado,
  vozBloqueada,
  vozSuportada,
  type Comando,
  type Reconhecedor,
} from "@/lib/voz";

type Item =
  | { id: string; tipo: "tutor"; titulo?: string; texto: string }
  | { id: string; tipo: "aluno"; texto: string }
  | { id: string; tipo: "resultado"; resultado: Resultado }
  | { id: string; tipo: "fontes"; fontes: { titulo: string; detalhe: string }[] };

// Em que ponto da conversa o aluno está. Define quais botões aparecem.
type Etapa =
  | { nome: "falando" } // tutora escrevendo/falando: nada para clicar
  | { nome: "convite"; moduloId: string; ordem: number }
  | { nome: "aula"; modulo: ModuloPublico; proxima: number }
  | { nome: "pre-prova"; modulo: ModuloPublico }
  | { nome: "prova"; modulo: ModuloPublico; q: number; respostas: number[] }
  | { nome: "pos-prova"; modulo: ModuloPublico; resultado: Resultado; proximo: ItemTrilha | null }
  | { nome: "livre" }; // trilha concluída ou erro: só perguntas ao material

const LETRAS = "ABCDEFGH";
const pausa = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
let contador = 0;
const novoId = () => `i${Date.now()}-${contador++}`;

const AVISO_PRIVACIDADE =
  "Aviso de privacidade: o reconhecimento de voz do navegador pode enviar o áudio a um serviço externo (no Chrome, ao Google). Use apenas para testes e não fale dados de pacientes nem informações confidenciais.";

export default function Chat({ nome, trilhaInicial }: { nome: string; trilhaInicial: ItemTrilha[] }) {
  const [itens, setItens] = useState<Item[]>([]);
  const [etapa, setEtapa] = useState<Etapa>({ nome: "falando" });
  const [input, setInput] = useState("");
  const [vozOn, setVozOn] = useState(true); // a voz da tutora começa ligada
  const [aguardandoToque, setAguardandoToque] = useState(false);
  const [ouvindo, setOuvindo] = useState(false);
  const [falandoVoz, setFalandoVoz] = useState(false);
  const [pensando, setPensando] = useState(false);
  const suporteBits = useSyncExternalStore(
    () => () => {},
    () =>
      (vozSuportada() ? 1 : 0) |
      (reconhecimentoSuportado() ? 2 : 0),
    () => 0
  );

  const suporte = {
    voz: (suporteBits & 1) !== 0,
    mic: (suporteBits & 2) !== 0,
  };

const vozAtiva = vozOn && suporte.voz;
  const trilha = useRef<ItemTrilha[]>(trilhaInicial);
  const execucao = useRef(0); // muda ao reiniciar: interrompe falas em andamento
  const iniciou = useRef(false);
  const fimRef = useRef<HTMLDivElement>(null);
  const vozRef = useRef(true); // espelho de vozOn para uso dentro de funções assíncronas
  const avisouBloqueio = useRef(false);
  const paradaPendente = useRef<number | undefined>(undefined);
  const ultimaFala = useRef<{ texto: string; titulo?: string } | null>(null);
  const etapaRef = useRef<Etapa>(etapa);
  const reconhecedor = useRef<Reconhecedor | null>(null);
  const avisouMic = useRef(false);
  const aoReceberFala = useRef<(texto: string) => void>(() => {});

  function avisar(texto: string) {
    setItens((p) => [...p, { id: novoId(), tipo: "tutor", texto }]);
  }

  // Escreve a fala da tutora palavra por palavra e, com a voz ligada, também a lê em voz alta.
  // Devolve false se a conversa foi reiniciada no meio.
  async function falar(texto: string, exec: number, titulo?: string, aoDigitar?: () => void): Promise<boolean> {
    const id = novoId();
    ultimaFala.current = { texto, titulo }; // guardada para o pedido "repita"
    setItens((p) => [...p, { id, tipo: "tutor", titulo, texto: "" }]);

    const emVoz = vozRef.current ? falarEmVoz(titulo ? `${titulo}. ${texto}` : texto) : null;
    if (emVoz) setFalandoVoz(true);

    let acumulado = "";
    for (const parte of texto.split(/(\s+)/)) {
      if (execucao.current !== exec) return false;
      acumulado += parte;
      const atual = acumulado;
      setItens((p) => p.map((it) => (it.id === id && it.tipo === "tutor" ? { ...it, texto: atual } : it)));
      if (parte.trim()) await pausa(12);
    }

    aoDigitar?.();
    if (emVoz) {
      await emVoz; // os botões só aparecem depois que ela termina de falar (ou ao "Pular a fala")
      setFalandoVoz(false);
      if (vozBloqueada() && !avisouBloqueio.current) {
        avisouBloqueio.current = true;
        avisar("O navegador bloqueou o áudio automático. Toque em qualquer botão e eu volto a falar.");
      }
    }
    return execucao.current === exec;
  }

  function silenciar() {
    pararFala();
    reconhecedor.current?.abort();
    setFalandoVoz(false);
    setOuvindo(false);
  }

  async function iniciar() {
    silenciar();
    setPensando(false);
    const exec = ++execucao.current;
    setItens([]);
    setInput("");
    setEtapa({ nome: "falando" });

    const t = trilha.current;
    const primeiroNome = nome.split(" ")[0];
    const aprovados = t.filter((x) => x.status === "aprovado").length;
    const atual = t.find((x) => x.status === "disponivel");

    const saudacao = `Olá, ${primeiroNome}! Eu sou a Clara, sua tutora de pesquisa clínica. Vou te guiar pela trilha, do conteúdo mais básico ao mais avançado, no seu ritmo. Para ligar ou desligar a minha voz, é só tocar na esfera azul. E você pode responder falando, pelo botão do microfone.`;
    if (!(await falar(saudacao, exec))) return;

    if (!atual) {
      const fim = `Você já concluiu os ${t.length} módulos da trilha. Parabéns! Se quiser rever algum assunto, é só perguntar aqui no chat.`;
      if (await falar(fim, exec)) setEtapa({ nome: "livre" });
      return;
    }

    const resumo = aprovados === 0 ? `A trilha tem ${t.length} módulos.` : `Você já concluiu ${aprovados} de ${t.length} módulos.`;
    const proximo = `${resumo} Agora vamos ao Módulo ${atual.ordem}: ${atual.titulo} (nível ${atual.nivel.toLowerCase()}, cerca de ${atual.duracaoMin} minutos).`;
    if (await falar(proximo, exec)) setEtapa({ nome: "convite", moduloId: atual.id, ordem: atual.ordem });
  }

  async function comecar(moduloId: string) {
    const exec = execucao.current;
    setEtapa({ nome: "falando" });

    let modulo: ModuloPublico | null = null;
    try {
      modulo = await abrirModulo(moduloId);
    } catch {
      modulo = null;
    }
    if (execucao.current !== exec) return;
    if (!modulo) {
      if (await falar("Não consegui abrir este módulo agora. Use o botão azul para reiniciar a conversa e tente de novo.", exec)) {
        setEtapa({ nome: "livre" });
      }
      return;
    }

    const partes = [
      modulo.status === "RASCUNHO" ? "Aviso: este conteúdo é um rascunho de exemplo e ainda não foi revisado por um especialista." : "",
      `Ao final deste módulo você será capaz de:\n${modulo.objetivos.map((o) => `• ${o}`).join("\n")}`,
    ].filter(Boolean);
    if (!(await falar(partes.join("\n\n"), exec, `Módulo ${modulo.ordem}: ${modulo.titulo}`))) return;
    await tocarAula(modulo, 0, exec);
  }

  async function tocarAula(modulo: ModuloPublico, i: number, exec: number) {
    setEtapa({ nome: "falando" });
    const secao = modulo.secoes[i];
    if (!(await falar(secao.texto, exec, secao.titulo))) return;
    if (i + 1 < modulo.secoes.length) setEtapa({ nome: "aula", modulo, proxima: i + 1 });
    else setEtapa({ nome: "pre-prova", modulo });
  }

  async function iniciarProva(modulo: ModuloPublico) {
    const exec = execucao.current;
    setEtapa({ nome: "falando" });
    const aviso = `Agora a avaliação: ${modulo.questoes.length} questões de múltipla escolha. Para ser aprovado você precisa de nota mínima de ${modulo.notaMinima}%. Pode refazer quantas vezes precisar, e cada tentativa fica registrada. Durante a prova eu não respondo dúvidas sobre o conteúdo.`;
    if (!(await falar(aviso, exec))) return;
    await fazerQuestao(modulo, 0, [], exec);
  }

  async function fazerQuestao(modulo: ModuloPublico, q: number, respostas: number[], exec: number) {
    setEtapa({ nome: "falando" });
    const questao = modulo.questoes[q];
    const titulo = `Questão ${q + 1} de ${modulo.questoes.length}`;
    if (!(await falar(questao.enunciado, exec, titulo))) return;
    setEtapa({ nome: "prova", modulo, q, respostas });

    // Com a voz ligada, as alternativas são lidas em seguida (e podem ser interrompidas).
    if (vozRef.current) {
      const lidas = questao.opcoes.map((o, i) => `Alternativa ${LETRAS[i]}: ${o}`).join(". ");
      setFalandoVoz(true);
      falarEmVoz(`${lidas}. Qual é a sua resposta?`).then(() => setFalandoVoz(false));
    }
  }

  async function responder(opcao: number) {
    if (etapa.nome !== "prova") return;
    const { modulo, q, respostas } = etapa;
    const exec = execucao.current;
    const novas = [...respostas, opcao];

    pararFala();
    setFalandoVoz(false);
    setItens((p) => [...p, { id: novoId(), tipo: "aluno", texto: `${LETRAS[opcao]}) ${modulo.questoes[q].opcoes[opcao]}` }]);

    if (q + 1 < modulo.questoes.length) {
      await fazerQuestao(modulo, q + 1, novas, exec);
      return;
    }

    setEtapa({ nome: "falando" });
    let r: Awaited<ReturnType<typeof enviarProva>>;
    try {
      r = await enviarProva(modulo.id, novas);
    } catch {
      r = { ok: false, erro: "Não consegui enviar suas respostas agora. Use o botão azul para reiniciar e tente de novo." };
    }
    if (execucao.current !== exec) return;
    if (!r.ok) {
      if (await falar(r.erro, exec)) setEtapa({ nome: "livre" });
      return;
    }

    trilha.current = r.trilha;
    const res = r.resultado;
    setItens((p) => [...p, { id: novoId(), tipo: "resultado", resultado: res }]);

    const mensagem = res.aprovado
      ? `Parabéns! Você acertou ${res.acertos} de ${res.total} (${res.nota}%) e foi aprovado no Módulo ${modulo.ordem}.`
      : `Você acertou ${res.acertos} de ${res.total} (${res.nota}%), e a nota mínima é ${res.notaMinima}%. Leia as explicações acima com calma. Você pode rever a aula ou refazer a avaliação quando quiser.`;
    if (!(await falar(mensagem, exec))) return;

    const proximo = r.trilha.find((x) => x.status === "disponivel") ?? null;
    if (res.aprovado && !proximo) {
      const fim = "Você concluiu toda a trilha de treinamento. Parabéns! Se quiser rever algum assunto, é só perguntar aqui no chat.";
      if (await falar(fim, exec)) setEtapa({ nome: "livre" });
      return;
    }
    setEtapa({ nome: "pos-prova", modulo, resultado: res, proximo });
  }

  async function perguntarTexto(texto: string) {
    const exec = execucao.current;
    const voltar = etapaRef.current;
    setInput("");
    setItens((p) => [...p, { id: novoId(), tipo: "aluno", texto }]);
    setEtapa({ nome: "falando" });

    let resposta: string;
    let fontes: { titulo: string; detalhe: string }[] = [];
    setPensando(true);
    try {
      const r = await perguntarAoMaterial(texto);
      resposta = r.resposta;
      fontes = r.fontes;
    } catch {
      resposta = "Não consegui consultar o material agora. Tente de novo em instantes.";
    }
    setPensando(false);
    if (execucao.current !== exec) return;
    const mostrarFontes = () => {
      if (fontes.length > 0) setItens((p) => [...p, { id: novoId(), tipo: "fontes", fontes }]);
    };
    if (await falar(resposta, exec, undefined, mostrarFontes)) setEtapa(voltar);
  }

  // Repete a última fala da tutora (aula, resposta ou questão), por texto ou por voz.
  async function repetir(pedido: string) {
    const ultima = ultimaFala.current;
    const exec = execucao.current;
    const voltar = etapaRef.current;
    setInput("");
    setItens((p) => [...p, { id: novoId(), tipo: "aluno", texto: pedido }]);
    if (!ultima) {
      avisar("Ainda não tenho nada para repetir.");
      return;
    }
    setEtapa({ nome: "falando" });
    if (await falar(ultima.texto, exec, ultima.titulo)) setEtapa(voltar);
  }

  function enviar(e: FormEvent) {
    e.preventDefault();
    const texto = input.trim();
    if (!texto || !podePerguntar) return;
    if (interpretarComando(texto) === "repetir") {
      repetir(texto);
      return;
    }
    perguntarTexto(texto);
  }

  // Comandos curtos por voz equivalem aos botões da etapa atual.
  function executarComando(cmd: Comando, e: Etapa): boolean {
    if (e.nome === "convite" && cmd === "avancar") {
      comecar(e.moduloId);
      return true;
    }
    if (e.nome === "aula" && cmd === "avancar") {
      tocarAula(e.modulo, e.proxima, execucao.current);
      return true;
    }
    if (e.nome === "pre-prova" && cmd === "avancar") {
      iniciarProva(e.modulo);
      return true;
    }
    if (e.nome === "pos-prova" && e.resultado.aprovado && e.proximo && cmd === "avancar") {
      comecar(e.proximo.id);
      return true;
    }
    if (e.nome === "pos-prova" && !e.resultado.aprovado && cmd === "rever") {
      tocarAula(e.modulo, 0, execucao.current);
      return true;
    }
    if (e.nome === "pos-prova" && !e.resultado.aprovado && cmd === "refazer") {
      iniciarProva(e.modulo);
      return true;
    }
    return false;
  }

  // O que fazer com o que o aluno falou ao microfone.
  function tratarFala(texto: string) {
    const e = etapaRef.current;
    if (e.nome === "falando") return;

    if (e.nome === "prova") {
      if (interpretarComando(texto) === "repetir") {
        fazerQuestao(e.modulo, e.q, e.respostas, execucao.current); // lê a questão e as alternativas de novo
        return;
      }
      const indice = interpretarAlternativa(texto, e.modulo.questoes[e.q].opcoes.length);
      if (indice === null) avisar(`Não entendi a alternativa (ouvi: "${texto}"). Diga apenas a letra, por exemplo: letra B.`);
      else responder(indice);
      return;
    }

    const cmd = interpretarComando(texto);
    if (cmd === "repetir") {
      repetir(texto);
      return;
    }
    if (cmd && executarComando(cmd, e)) return;
    perguntarTexto(texto);
  }

  function alternarVoz() {
    if (!suporte.voz) {
      avisar("Este navegador não oferece voz sintetizada. Tente o Chrome ou o Edge.");
      return;
    }
    const novo = !vozRef.current;
    vozRef.current = novo;
    setVozOn(novo);
    if (novo) {
      setFalandoVoz(true);
      falarEmVoz("Voz ativada. A partir de agora eu leio as minhas falas em voz alta.").then(() => setFalandoVoz(false));
    } else {
      pararFala();
      setFalandoVoz(false);
    }
  }

  function alternarMicrofone() {
    if (ouvindo) {
      reconhecedor.current?.stop();
      return;
    }
    if (!suporte.mic) {
      avisar("Este navegador não permite reconhecimento de voz. Use o Chrome ou o Edge, ou digite sua resposta.");
      return;
    }
    const r = criarReconhecedor();
    if (!r) return;

    pararFala(); // não ouvir a própria tutora
    setFalandoVoz(false);
    if (!avisouMic.current) {
      avisouMic.current = true;
      avisar(AVISO_PRIVACIDADE);
    }

    r.lang = "pt-BR";
    r.interimResults = true;
    r.continuous = false;
    r.maxAlternatives = 1;
    r.onresult = (ev) => {
      let parcial = "";
      let final = "";
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const res = ev.results[i];
        if (res.isFinal) final += res[0].transcript;
        else parcial += res[0].transcript;
      }
      if (final.trim()) {
        setInput("");
        aoReceberFala.current(final.trim());
      } else {
        setInput(parcial);
      }
    };
    r.onerror = (ev) => {
      setOuvindo(false);
      if (ev.error === "not-allowed" || ev.error === "service-not-allowed") {
        avisar("O navegador bloqueou o microfone. Clique no cadeado ao lado do endereço, permita o microfone e tente de novo.");
      } else if (ev.error === "audio-capture") {
        avisar("Não encontrei um microfone neste dispositivo.");
      } else if (ev.error === "network") {
        avisar("O serviço de reconhecimento de voz não respondeu. Verifique a conexão com a internet.");
      }
      // "no-speech" e "aborted": nada a avisar
    };
    r.onend = () => {
      setOuvindo(false);
      reconhecedor.current = null;
      setInput((v) => v); // mantém o texto parcial, se houver
    };

    reconhecedor.current = r;
    try {
      r.start();
      setOuvindo(true);
    } catch {
      setOuvindo(false);
    }
  }

  function anexar() {
    if (!podePerguntar) return;
    avisar("O envio de anexos ainda não está disponível nesta versão de demonstração.");
  }

  // Inicializa a tutora e controla o ciclo de vida da voz no navegador.
  useEffect(() => {
    window.clearTimeout(paradaPendente.current);

    let cancelado = false;
    let timerInicio: number | undefined;
    let timerAviso: number | undefined;

    const iniciarAdiado = () => {
      if (cancelado || iniciou.current) return;

      timerInicio = window.setTimeout(() => {
        if (cancelado || iniciou.current) return;

        iniciou.current = true;
        iniciar();
      }, 0);
    };

    // Sem suporte à síntese de voz: continua no modo texto.
    if (!vozSuportada()) {
      vozRef.current = false;
      iniciarAdiado();
    } else if (ativacaoDoUsuario()) {
      // O navegador já registrou uma interação do usuário.
      iniciarAdiado();
    } else {
      // Aguarda a primeira interação para liberar o áudio.
      timerAviso = window.setTimeout(() => {
        if (!cancelado) setAguardandoToque(true);
      }, 0);

      const comecar = () => {
        if (cancelado) return;

        if (timerAviso !== undefined) {
          window.clearTimeout(timerAviso);
        }

        window.removeEventListener("pointerdown", comecar);
        window.removeEventListener("keydown", comecar);

        setAguardandoToque(false);
        iniciarAdiado();
      };

      window.addEventListener("pointerdown", comecar, { once: true });
      window.addEventListener("keydown", comecar, { once: true });
    }

    return () => {
      cancelado = true;

      if (timerInicio !== undefined) {
        window.clearTimeout(timerInicio);
      }

      if (timerAviso !== undefined) {
        window.clearTimeout(timerAviso);
      }

      // Evita interromper a voz durante a remontagem do Strict Mode.
      paradaPendente.current = window.setTimeout(() => {
        pararFala();
        reconhecedor.current?.abort();
      }, 150);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  
  // Os callbacks do microfone sempre chamam a versão mais recente destas funções.
  useEffect(() => {
    etapaRef.current = etapa;
    aoReceberFala.current = tratarFala;
  });

  useEffect(() => {
    fimRef.current?.scrollIntoView({ block: "end" });
  }, [itens, etapa]);

  const podePerguntar = etapa.nome !== "falando" && etapa.nome !== "prova";
  const placeholder = ouvindo ? "Ouvindo..." : etapa.nome === "prova" ? "Diga ou toque na alternativa" : "Digite";

  return (
    <main className="relative flex h-dvh flex-col bg-white text-neutral-900">
      <header className="flex flex-col items-center pb-3 pt-8">
        <button
          type="button"
          onClick={alternarVoz}
          aria-pressed={vozAtiva}
          aria-label={vozAtiva ? "Voz ligada. Toque para desligar" : "Voz desligada. Toque para ligar"}
          className="rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-4"
        >
          <div
            aria-hidden="true"
            className={`size-24 rounded-full shadow-[0_8px_30px_rgba(91,124,240,0.35)] transition ${
              etapa.nome === "falando" || falandoVoz ? "animate-pulse" : ""
            } ${vozAtiva ? "" : "opacity-50 grayscale"}`}
            style={{
              background:
                "radial-gradient(ellipse at 50% 0%, #5b7cf0 0%, #7f98f4 40%, #b9c6fa 75%, #d3dbfc 100%)",
            }}
          />
        </button>
        <p className="mt-2 text-xs text-neutral-500">
          {vozAtiva ? "Voz ligada" : "Voz desligada"} (toque na esfera para {vozAtiva ? "desligar" : "ligar"})
        </p>
      </header>

      <div className="flex-1 overflow-y-auto px-4">
        <div className="mx-auto max-w-2xl space-y-5 pb-4">
          {itens.map((it) => {
            if (it.tipo === "tutor") {
              return (
                <div key={it.id} className="max-w-[40rem]">
                  {it.titulo && <p className="mb-1 text-[15px] font-semibold">{it.titulo}</p>}
                  <p className="whitespace-pre-wrap text-[15px] leading-relaxed">
                    {it.texto || <span className="text-neutral-400">...</span>}
                  </p>
                </div>
              );
            }
            if (it.tipo === "aluno") {
              return (
                <div key={it.id} className="flex justify-end">
                  <p className="max-w-[85%] whitespace-pre-wrap rounded-2xl bg-blue-50 px-4 py-2 text-[15px] leading-relaxed">
                    {it.texto}
                  </p>
                </div>
              );
            }
            if (it.tipo === "fontes") {
              return (
                <p key={it.id} className="max-w-[40rem] text-xs leading-relaxed text-neutral-500">
                  Fontes: {it.fontes.map((f) => `${f.titulo} (${f.detalhe})`).join("; ")}
                </p>
              );
            }
            return <CartaoResultado key={it.id} r={it.resultado} />;
          })}

          {pensando && <p className="animate-pulse text-[15px] text-neutral-500">Clara está consultando o material...</p>}

          {aguardandoToque && (
            <p className="animate-pulse text-[15px] text-neutral-500">
              Toque em qualquer lugar da tela para a Clara começar a falar com você.
            </p>
          )}

          {/* Ações da etapa atual */}
          <div className="flex flex-wrap gap-2">
            {falandoVoz && (
              <Botao
                secundario
                onClick={() => {
                  pararFala();
                  setFalandoVoz(false);
                }}
              >
                Pular a fala
              </Botao>
            )}
            {etapa.nome === "convite" && (
              <Botao onClick={() => comecar(etapa.moduloId)}>Começar o Módulo {etapa.ordem}</Botao>
            )}
            {etapa.nome === "aula" && (
              <Botao onClick={() => tocarAula(etapa.modulo, etapa.proxima, execucao.current)}>Continuar</Botao>
            )}
            {etapa.nome === "pre-prova" && (
              <Botao onClick={() => iniciarProva(etapa.modulo)}>Fazer a avaliação</Botao>
            )}
            {etapa.nome === "pos-prova" && etapa.resultado.aprovado && etapa.proximo && (
              <Botao onClick={() => comecar(etapa.proximo!.id)}>Ir para o Módulo {etapa.proximo.ordem}</Botao>
            )}
            {etapa.nome === "pos-prova" && !etapa.resultado.aprovado && (
              <>
                <Botao onClick={() => tocarAula(etapa.modulo, 0, execucao.current)}>Rever a aula</Botao>
                <Botao secundario onClick={() => iniciarProva(etapa.modulo)}>
                  Refazer a avaliação
                </Botao>
              </>
            )}
          </div>

          {etapa.nome === "prova" && (
            <div className="space-y-2">
              {etapa.modulo.questoes[etapa.q].opcoes.map((texto, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => responder(i)}
                  className="flex w-full gap-3 rounded-xl border border-neutral-200 px-4 py-3 text-left text-[15px] hover:border-blue-400 hover:bg-blue-50"
                >
                  <span className="font-medium text-neutral-500">{LETRAS[i]}</span>
                  <span>{texto}</span>
                </button>
              ))}
            </div>
          )}
          <div ref={fimRef} />
        </div>
      </div>

      <form onSubmit={enviar} className="px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto flex max-w-2xl items-center gap-2 rounded-full border border-neutral-200 bg-white py-2 pl-4 pr-2 shadow-sm focus-within:border-blue-400">
          <button
            type="button"
            aria-label="Anexar arquivo"
            onClick={anexar}
            className="flex size-9 shrink-0 items-center justify-center rounded-full text-neutral-800 hover:bg-neutral-100"
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>

          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={placeholder}
            aria-label="Mensagem"
            autoComplete="off"
            disabled={!podePerguntar}
            className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-neutral-400 disabled:cursor-not-allowed"
          />

          <button
            type="button"
            aria-label={ouvindo ? "Parar de ouvir" : "Falar com a tutora"}
            aria-pressed={ouvindo}
            onClick={alternarMicrofone}
            className={`flex size-10 shrink-0 items-center justify-center rounded-full ${
              ouvindo ? "animate-pulse bg-red-100 text-red-600" : "bg-neutral-100 text-neutral-700"
            } hover:brightness-95`}
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="9" y="3" width="6" height="11" rx="3" />
              <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
              {!ouvindo && <path d="M4 4l16 16" />}
            </svg>
          </button>

          <button
            type="button"
            aria-label="Reiniciar a conversa"
            onClick={() => iniciar()}
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#5b7cf0] text-white hover:brightness-110"
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
      </form>
    </main>
  );
}

function Botao({ children, onClick, secundario }: { children: ReactNode; onClick: () => void; secundario?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        secundario
          ? "rounded-full border border-neutral-300 px-5 py-2.5 text-[15px] font-medium text-neutral-800 hover:bg-neutral-50"
          : "rounded-full bg-[#5b7cf0] px-5 py-2.5 text-[15px] font-medium text-white hover:brightness-110"
      }
    >
      {children}
    </button>
  );
}

function CartaoResultado({ r }: { r: Resultado }) {
  return (
    <div className="rounded-2xl border border-neutral-200 p-4">
      <p className="text-[15px] font-semibold">
        Resultado: {r.acertos} de {r.total} ({r.nota}%), {r.aprovado ? "aprovado" : "não aprovado"}
      </p>
      <ul className="mt-3 space-y-4">
        {r.itens.map((it, i) => (
          <li key={it.questaoId} className="text-sm leading-relaxed">
            <p className="font-medium">
              {i + 1}. {it.enunciado}
            </p>
            <p className={it.acertou ? "mt-1 text-green-700" : "mt-1 text-red-700"}>
              {it.acertou ? "Correta" : "Incorreta"}. Sua resposta: {LETRAS[it.escolhida]}) {it.opcoes[it.escolhida]}
            </p>
            {!it.acertou && (
              <p className="text-neutral-800">
                Resposta correta: {LETRAS[it.correta]}) {it.opcoes[it.correta]}
              </p>
            )}
            <p className="text-neutral-600">{it.explicacao}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
