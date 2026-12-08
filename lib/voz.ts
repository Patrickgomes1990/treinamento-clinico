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
export function dividirEmTrechos(texto: string, max = 160): string[] {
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

export type Comando = "avancar" | "rever" | "refazer" | "repetir";

// Comandos curtos para navegar só com a voz ("continuar", "rever a aula", "refazer").
export function interpretarComando(transcricao: string): Comando | null {
  const t = normalizar(transcricao);
  if (t.split(" ").filter(Boolean).length > 6) return null;
  // "refazer a avaliação" / "tentar de novo" (vem ANTES do pedido para repetir a fala)
  if (
    /\b(refazer|refaca|tentar de novo|nova tentativa)\b/.test(t) ||
    (/\b(repetir|repita|repete)\b/.test(t) && /\b(avaliacao|prova)\b/.test(t))
  ) {
    return "refazer";
  }
  // Pedido para a tutora repetir o que acabou de dizer
  if (/\b(repita|repete|repetir|repetindo|de novo|outra vez|nao entendi|nao ouvi)\b/.test(t)) return "repetir";
  if (/\b(rever|revisar|reler|voltar)\b/.test(t)) return "rever";
  if (/\b(continuar|continua|seguir|segue|avancar|proximo|proxima|comecar|iniciar|vamos|bora|pode ser|sim|ok|avaliacao|prova)\b/.test(t)) {
    return "avancar";
  }
  return null;
}

// ---------- Síntese de voz (a tutora fala) ----------
//
// Problemas reais do navegador que este motor contorna:
//  - o Chrome só carrega a lista de vozes depois do primeiro pedido, então a primeira fala
//    pode sair com a voz padrão e as seguintes com outra voz;
//  - algumas vozes (principalmente as "Google", que vêm da rede) podem ficar mudas SEM dar erro;
//  - utterances longas são cortadas por certas vozes.
// Por isso: espera a lista de vozes, prefere vozes instaladas no computador, fala em trechos
// curtos e, se um trecho não produzir som, tenta automaticamente a próxima voz.

export interface VozInfo {
  name: string;
  lang: string;
  localService: boolean;
  voiceURI: string;
}

export interface EventosFala {
  onstart(): void;
  onend(): void;
  onerror(erro: string): void;
}

// Camada fina sobre o speechSynthesis (existe para podermos testar com um motor falso).
export interface Motor {
  vozes(): VozInfo[];
  aoMudarVozes(cb: () => void): () => void;
  falar(texto: string, voz: VozInfo | null, ev: EventosFala): void;
  cancelar(): void;
}

export interface OpcoesVoz {
  esperaVozesMs?: number; // quanto esperar a lista de vozes carregar
  esperaInicioMs?: number; // quanto esperar o áudio começar antes de trocar de voz
  fatorMinimo?: number; // ms mínimos de fala por caractere para considerar que houve áudio de verdade
}

export function vozSuportada(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
}

let motorDoNavegadorCache: Motor | null = null;

export function motorDoNavegador(): Motor | null {
  if (!vozSuportada()) return null;
  if (motorDoNavegadorCache) return motorDoNavegadorCache;

  const s = window.speechSynthesis;
  const emUso = new Set<SpeechSynthesisUtterance>(); // evita que o navegador descarte a fala no meio

  motorDoNavegadorCache = {
    vozes: () =>
      s.getVoices().map((v) => ({ name: v.name, lang: v.lang, localService: v.localService, voiceURI: v.voiceURI })),
    aoMudarVozes(cb) {
      s.addEventListener("voiceschanged", cb);
      return () => s.removeEventListener("voiceschanged", cb);
    },
    falar(texto, voz, ev) {
      const u = new SpeechSynthesisUtterance(texto);
      u.lang = "pt-BR";
      if (voz) {
        const real = s.getVoices().find((v) => v.voiceURI === voz.voiceURI);
        if (real) u.voice = real;
      }
      u.onstart = () => ev.onstart();
      u.onend = () => {
        emUso.delete(u);
        ev.onend();
      };
      u.onerror = (e) => {
        emUso.delete(u);
        ev.onerror(e.error);
      };
      emUso.add(u);
      s.speak(u);
    },
    cancelar() {
      if (s.speaking || s.pending) s.cancel(); // cancelar sem necessidade atrapalha a fala seguinte no Chrome
    },
  };
  return motorDoNavegadorCache;
}

// ===== SUAS PREFERÊNCIAS DE VOZ (edite aqui) =====
// Nomes (ou partes de nomes) das vozes que você prefere, da MAIS para a MENOS preferida.
// Para ver os nomes que existem no seu navegador: F12 > Console, e rode
//   speechSynthesis.getVoices().map(v => v.name)
// Exemplo: ["Francisca", "Google", "Maria"]
// Padrão: vozes femininas conhecidas em português do Brasil (a tutora é a Clara).
// Windows/Edge: Francisca, Thalita, Brenda, Giovanna, Leticia, Manuela, Yara, Maria. Chrome: "Google". macOS: Luciana.
export const VOZES_PREFERIDAS: string[] = [
  "Francisca", "Thalita", "Brenda", "Giovanna", "Leticia", "Manuela", "Yara", "Google", "Maria", "Luciana", "Vitoria",
];
// Vozes que você quer evitar (por exemplo, masculinas). Só entram se nenhuma outra funcionar.
// Exemplo: ["Daniel", "Antonio", "Felipe"]
// Padrão: vozes masculinas conhecidas. Só entram se nenhuma outra voz funcionar.
export const VOZES_EVITADAS: string[] = ["Daniel", "Antonio", "Felipe", "Donato", "Fabio", "Humberto", "Julio", "Nicolau", "Valerio"];

// Sem preferências, a ordem é: pt-BR; neurais (Edge); instaladas no computador; "Google" (de rede) por último.
// Quando duas vozes empatam, vale a ordem em que o navegador as lista (por isso vale preencher a lista acima).
export function ordenarVozes(
  vozes: VozInfo[],
  preferidas: string[] = VOZES_PREFERIDAS,
  evitadas: string[] = VOZES_EVITADAS
): VozInfo[] {
  const contem = (nome: string, trecho: string) => nome.toLowerCase().includes(trecho.toLowerCase());
  const pontos = (v: VozInfo) => {
    const lang = v.lang.toLowerCase().replace("_", "-");
    if (!lang.startsWith("pt")) return null;
    let p = lang === "pt-br" ? 10 : 0;
    if (/natural/i.test(v.name)) p += 7;
    else if (v.localService) p += 5;
    if (/google/i.test(v.name)) p -= 3;
    const i = preferidas.findIndex((x) => contem(v.name, x));
    if (i >= 0) p += 100 - i * 10; // quem está no topo da sua lista vence
    if (evitadas.some((x) => contem(v.name, x))) p -= 200;
    return p;
  };
  return vozes
    .map((v) => ({ v, p: pontos(v) }))
    .filter((x): x is { v: VozInfo; p: number } => x.p !== null)
    .sort((a, b) => b.p - a.p)
    .map((x) => x.v);
}

let token = 0;
let bloqueada = false;
let preferida: string | undefined; // voiceURI da voz que já funcionou (a voz padrão do navegador nunca é gravada aqui)
let ultimaVozAvisada: string | undefined;
const vozesRuins = new Set<string>();

export function reiniciarMemoriaDeVoz(): void {
  preferida = undefined;
  ultimaVozAvisada = undefined;
  vozesRuins.clear();
  bloqueada = false;
}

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

export function pararFala(motor: Motor | null = motorDoNavegador()): void {
  token++;
  motor?.cancelar();
}

function aguardarVozes(motor: Motor, ms: number): Promise<void> {
  if (motor.vozes().length > 0) return Promise.resolve();
  return new Promise((resolve) => {
    let remover = () => {};
    const limite = setTimeout(() => {
      remover();
      resolve();
    }, ms);
    remover = motor.aoMudarVozes(() => {
      if (motor.vozes().length > 0) {
        clearTimeout(limite);
        remover();
        resolve();
      }
    });
  });
}

type ResultadoTrecho = "ok" | "falhou" | "bloqueada" | "cancelada";

function falarTrecho(motor: Motor, trecho: string, voz: VozInfo | null, op: Required<OpcoesVoz>): Promise<ResultadoTrecho> {
  return new Promise((resolve) => {
    const t0 = Date.now();
    let iniciou = false;
    let fechado = false;
    const fechar = (r: ResultadoTrecho) => {
      if (fechado) return;
      fechado = true;
      clearTimeout(vigia);
      clearTimeout(limite);
      resolve(r);
    };
    // Se o áudio não começar a tempo, a voz travou: cancela e deixa o chamador tentar outra.
    const vigia = setTimeout(() => {
      if (!iniciou) {
        motor.cancelar();
        fechar("falhou");
      }
    }, op.esperaInicioMs);
    // Se o navegador nunca avisar o fim, não deixamos a tela presa.
    const limite = setTimeout(() => fechar(iniciou ? "ok" : "falhou"), 4000 + trecho.length * 120);

    motor.falar(trecho, voz, {
      onstart: () => {
        iniciou = true;
        clearTimeout(vigia);
      },
      onend: () => {
        // Voz muda costuma "terminar" na hora, sem falar nada: duração absurdamente curta = falha.
        const duracao = Date.now() - t0;
        fechar(duracao < Math.min(400, trecho.length * op.fatorMinimo) ? "falhou" : "ok");
      },
      onerror: (erro) =>
        fechar(erro === "not-allowed" ? "bloqueada" : erro === "canceled" || erro === "interrupted" ? "cancelada" : "falhou"),
    });
  });
}

// Fala o texto e resolve quando termina (ou quando pararFala() é chamada).
export async function falarEmVoz(
  texto: string,
  motor: Motor | null = motorDoNavegador(),
  opcoes: OpcoesVoz = {}
): Promise<void> {
  if (!motor) return;
  const op = { esperaVozesMs: 2500, esperaInicioMs: 3500, fatorMinimo: 8, ...opcoes };
  const meu = ++token;
  bloqueada = false;

  await aguardarVozes(motor, op.esperaVozesMs);
  if (token !== meu) return;

  const candidatas = ordenarVozes(motor.vozes())
    .filter((v) => !vozesRuins.has(v.voiceURI))
    .slice(0, 3);
  let fila: (VozInfo | null)[] = [...candidatas, null]; // null = voz padrão do navegador, o último recurso
  if (preferida !== undefined) {
    const alvo = fila.find((v) => v?.voiceURI === preferida);
    if (alvo !== undefined) fila = [alvo, ...fila.filter((v) => v !== alvo)];
  }

  for (const trecho of dividirEmTrechos(textoParaFala(texto), 160)) {
    let falou = false;
    for (const voz of [...fila]) {
      if (token !== meu) return;
      const r = await falarTrecho(motor, trecho, voz, op);
      if (token !== meu) return;

      if (r === "ok") {
        const nomeUsado = voz?.name ?? "voz padrão do navegador";
        if (nomeUsado !== ultimaVozAvisada) {
          console.info(`[voz] usando: ${nomeUsado}`);
          ultimaVozAvisada = nomeUsado;
        }
        preferida = voz ? voz.voiceURI : undefined; // a voz padrão nunca vira "preferida"
        fila = [voz, ...fila.filter((v) => v !== voz)];
        falou = true;
        break;
      }
      if (r === "bloqueada") {
        bloqueada = true;
        return;
      }
      if (voz) vozesRuins.add(voz.voiceURI);
      console.warn(`[voz] sem áudio com "${voz?.name ?? "voz padrão"}". Tentando a próxima.`);
      fila = fila.filter((v) => v !== voz);
    }
    if (!falou) {
      console.warn("[voz] nenhuma voz conseguiu falar. Seguindo só com texto.");
      return;
    }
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
