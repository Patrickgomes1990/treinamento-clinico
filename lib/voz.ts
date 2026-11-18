// Voz no navegador (Web Speech API): gratuita, ideal para validar a experiência.
// Limites conhecidos, por isso NÃO é a solução de produção (Etapa 6):
//  - a qualidade das vozes varia por navegador e sistema;
//  - o reconhecimento de fala costuma enviar o áudio a um serviço externo (ex.: Google, no Chrome);
//  - o microfone só funciona em HTTPS ou em localhost.

// ---------- Funções puras (testáveis sem navegador) ----------

// Siglas lidas como letras soam melhor quando escritas por extenso para o sintetizador.
const SIGLAS: [RegExp, string][] = [
  [/\bTCLE\b/g, "tê cê éle ê"],
  [/\bEAGs\b/g, "ê á guês"],
  [/\bEAG\b/g, "ê á guê"],
  [/\bLGPD\b/g, "éle guê pê dê"],
  [/\bANPD\b/g, "á ene pê dê"],
  [/\bICH\b/g, "í cê agá"],
  [/\bGCP\b/g, "guê cê pê"],
  [/\bBPC\b/g, "bê pê cê"],
  [/\bORPCs?\b/g, "ó érre pê cê"],
  [/\bCRF\b/g, "cê érre éfe"],
  [/\bDDCM\b/g, "dê dê cê ême"],
  [/\bDEEC\b/g, "dê ê ê cê"],
  [/\bRDC\b/g, "érre dê cê"],
  [/\bCNS\b/g, "cê ene ésse"],
  [/\bDPO\b/g, "dê pê ó"],
  [/\bFDA\b/g, "éfe dê á"],
  [/\bE6\(R3\)/g, "é seis, erre três"],
  [/\bE8\(R1\)/g, "é oito, erre um"],
  [/\bE2A\b/g, "é dois á"],
  [/\bnº\s*/g, "número "],
  [/(\d+)%/g, "$1 por cento"],
  [/(\d)\/(\d)/g, "$1 barra $2"],
];

export function textoParaFala(texto: string): string {
  let t = texto
    .split(/\r?\n/)
    .map((l) => l.replace(/^[•\-]\s*/, "").trim())
    .filter(Boolean)
    .map((l) => (/[.!?:;]$/.test(l) ? l : `${l}.`))
    .join(" ");
  for (const [re, sub] of SIGLAS) t = t.replace(re, sub);
  return t;
}

// Vozes de alguns navegadores cortam falas longas: falamos em trechos curtos.
export function dividirEmTrechos(texto: string, max = 200): string[] {
  const frases = texto.split(/(?<=[.!?;:])\s+/).filter(Boolean);
  const trechos: string[] = [];
  let atual = "";
  const fechar = () => {
    if (atual) trechos.push(atual);
    atual = "";
  };

  for (const frase of frases) {
    if (frase.length > max) {
      fechar();
      let resto = frase;
      while (resto.length > max) {
        let corte = resto.lastIndexOf(", ", max);
        if (corte < 40) corte = resto.lastIndexOf(" ", max);
        if (corte <= 0) corte = max;
        trechos.push(resto.slice(0, corte + 1).trim());
        resto = resto.slice(corte + 1).trim();
      }
      atual = resto;
    } else if (atual && atual.length + 1 + frase.length > max) {
      fechar();
      atual = frase;
    } else {
      atual = atual ? `${atual} ${frase}` : frase;
    }
  }
  fechar();
  return trechos;
}

function normalizar(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const LETRAS: Record<string, number> = {
  a: 0, b: 1, be: 1, c: 2, ce: 2, se: 2, d: 3, de: 3, e: 4, f: 5,
  um: 0, primeira: 0, primeiro: 0, dois: 1, segunda: 1, segundo: 1,
  tres: 2, terceira: 2, terceiro: 2, quatro: 3, quarta: 3, quarto: 3,
};

// "letra B", "alternativa c", "b", "a segunda"... devolve o índice da alternativa ou null.
export function interpretarAlternativa(transcricao: string, quantidade: number): number | null {
  const t = normalizar(transcricao);
  const tokens = t.split(" ").filter(Boolean);
  const explicita = /\b(?:letra|alternativa|opcao|item)\s+([a-z]+)\b/.exec(t);

  let indice: number | undefined;
  if (explicita) indice = LETRAS[explicita[1]];
  if (indice === undefined && tokens.length <= 3) {
    for (let i = tokens.length - 1; i >= 0; i--) {
      if (tokens[i] in LETRAS) {
        indice = LETRAS[tokens[i]];
        break;
      }
    }
  }
  return indice !== undefined && indice < quantidade ? indice : null;
}

export type Comando = "avancar" | "rever" | "refazer";

// Comandos curtos para navegar só com a voz ("continuar", "rever a aula", "refazer").
export function interpretarComando(transcricao: string): Comando | null {
  const t = normalizar(transcricao);
  if (t.split(" ").filter(Boolean).length > 5) return null;
  if (/\b(refazer|repetir|de novo|outra vez)\b/.test(t)) return "refazer";
  if (/\b(rever|revisar|reler|voltar)\b/.test(t)) return "rever";
  if (/\b(continuar|continua|seguir|segue|avancar|proximo|proxima|comecar|iniciar|vamos|bora|pode ser|sim|ok|avaliacao|prova)\b/.test(t)) {
    return "avancar";
  }
  return null;
}

// ---------- Navegador: síntese de voz (a tutora fala) ----------

export function vozSuportada(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
}

function escolherVoz(): SpeechSynthesisVoice | null {
  const vozes = window.speechSynthesis.getVoices();
  const pt = vozes.filter((v) => v.lang.toLowerCase().replace("_", "-").startsWith("pt-br"));
  const qualquerPt = vozes.filter((v) => v.lang.toLowerCase().startsWith("pt"));
  const lista = pt.length ? pt : qualquerPt;
  return lista.find((v) => /natural|online|google|francisca|luciana|vitoria|thalita/i.test(v.name)) ?? lista[0] ?? null;
}

let token = 0;
let bloqueada = false;
const emUso = new Set<SpeechSynthesisUtterance>(); // evita que o navegador descarte a fala no meio

// Chrome, Edge e Safari só deixam o site falar depois de um clique ou toque do usuário na página.
// Quando se chega ao chat clicando em um perfil na tela de login, essa condição já foi cumprida.
export function ativacaoDoUsuario(): boolean {
  if (typeof navigator === "undefined") return false;
  const n = navigator as unknown as { userActivation?: { hasBeenActive: boolean } };
  return n.userActivation?.hasBeenActive === true;
}

// true se a última fala foi barrada pelo navegador por falta de interação do usuário.
export function vozBloqueada(): boolean {
  return bloqueada;
}

export function pararFala(): void {
  token++;
  if (vozSuportada()) window.speechSynthesis.cancel();
}

// Fala o texto e resolve quando termina (ou quando pararFala() é chamada).
export async function falarEmVoz(texto: string): Promise<void> {
  if (!vozSuportada()) return;
  const meu = ++token;
  bloqueada = false;
  const voz = escolherVoz();

  for (const trecho of dividirEmTrechos(textoParaFala(texto))) {
    if (token !== meu) return;
    await new Promise<void>((resolve) => {
      const u = new SpeechSynthesisUtterance(trecho);
      u.lang = "pt-BR";
      if (voz) u.voice = voz;
      // Segurança: se o navegador não avisar o fim, não deixamos a tela presa.
      const limite = setTimeout(resolve, 4000 + trecho.length * 120);
      const fim = () => {
        clearTimeout(limite);
        emUso.delete(u);
        resolve();
      };
      u.onend = fim;
      u.onerror = (ev) => {
        if (ev.error === "not-allowed") bloqueada = true;
        fim();
      };
      emUso.add(u);
      window.speechSynthesis.speak(u);
    });
  }
}

// ---------- Navegador: reconhecimento de fala (o aluno fala) ----------

export interface EventoResultado {
  resultIndex: number;
  results: ArrayLike<{ isFinal: boolean; [i: number]: { transcript: string } }>;
}

export interface Reconhecedor {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((e: EventoResultado) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type Construtor = new () => Reconhecedor;

function construtor(): Construtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: Construtor; webkitSpeechRecognition?: Construtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function reconhecimentoSuportado(): boolean {
  return construtor() !== null;
}

export function criarReconhecedor(): Reconhecedor | null {
  const C = construtor();
  return C ? new C() : null;
}
