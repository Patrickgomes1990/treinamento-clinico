import type { Message, TutorProvider } from "./types";

const ANEXO = "📎";
const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

const saudacao = `Olá! Eu sou a Clara, sua tutora de pesquisa clínica. Vou te acompanhar do conceito mais básico até os temas avançados, no seu ritmo.

Módulo 1: Introdução à pesquisa clínica
Pesquisa clínica é o estudo conduzido com seres humanos para avaliar a segurança e a eficácia de medicamentos, vacinas, dispositivos ou procedimentos. Como envolve pessoas, ela segue regras éticas e de qualidade reconhecidas internacionalmente, como as Boas Práticas Clínicas (ICH-GCP).

Para começar: com suas palavras, por que você acha que os estudos clínicos precisam de regras tão rígidas?`;

const avisoAnexo =
  "Recebi o arquivo. No modo de demonstração eu ainda não leio anexos, mas na versão completa você poderá enviar documentos para discutirmos.";

const final =
  "Este é o modo de demonstração, com um roteiro curto. Quando conectarmos a IA real, eu responderei livremente usando o conteúdo aprovado do treinamento.";

function resposta(falas: string[]): string {
  const n = falas.length;
  const ultima = (falas[n - 1] ?? "").toLowerCase();

  if (n === 0) return saudacao;

  if (n === 1) {
    const acertou = /segur|particip|paciente|prote|ética|etica|direito/.test(ultima);
    const abertura = acertou
      ? "Isso mesmo! A principal razão é proteger os direitos, a segurança e o bem-estar dos participantes, além de garantir que os dados do estudo sejam confiáveis."
      : "Boa reflexão. O ponto central das regras é proteger os direitos, a segurança e o bem-estar dos participantes, além de garantir que os dados do estudo sejam confiáveis.";
    return `${abertura}

Um dos pilares dessa proteção é o consentimento: antes de qualquer procedimento do estudo, a pessoa precisa receber informações claras e decidir livremente se quer participar.

Pergunta rápida: qual documento registra que o participante foi informado e concordou em participar?
A) Protocolo
B) TCLE (Termo de Consentimento Livre e Esclarecido)
C) Brochura do Investigador`;
  }

  if (n === 2) {
    const acertou = /\bb\b|tcle|consentimento/.test(ultima);
    const feedback = acertou
      ? "Correto! O TCLE registra que o participante recebeu as informações e concordou, de forma voluntária, em participar."
      : "Quase. O protocolo descreve objetivos e metodologia do estudo, e a Brochura do Investigador reúne os dados sobre o produto em estudo. O documento que registra a concordância do participante é o TCLE.";
    return `${feedback}

Você concluiu o Módulo 1 da demonstração. Na versão completa, aqui o sistema registraria sua nota e liberaria o Módulo 2 (ICH-GCP em detalhe).`;
  }

  return final;
}

export const mockTutor: TutorProvider = {
  async *reply(history: Message[]) {
    await esperar(600);

    const falas = history.filter((m) => m.role === "user").map((m) => m.text);
    const ultima = falas[falas.length - 1] ?? "";
    const texto = ultima.startsWith(ANEXO)
      ? avisoAnexo
      : resposta(falas.filter((t) => !t.startsWith(ANEXO)));

    // Efeito de digitação, palavra por palavra
    for (const trecho of texto.split(/(\s+)/)) {
      yield trecho;
      if (trecho.trim()) await esperar(22);
    }
  },
};
