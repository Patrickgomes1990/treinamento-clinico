"use client";

import { useEffect, useRef, useState } from "react";
import { mockTutor } from "@/lib/tutor/mock-tutor";
import type { Message, TutorProvider } from "@/lib/tutor/types";

// Para trocar pela IA real no futuro, basta apontar para outro provider aqui.
const tutor: TutorProvider = mockTutor;

let contador = 0;
const novoId = () => `m${Date.now()}-${contador++}`;

export default function Chat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [micOn, setMicOn] = useState(false);

  const fimRef = useRef<HTMLDivElement>(null);
  const arquivoRef = useRef<HTMLInputElement>(null);
  const iniciou = useRef(false);
  const execucao = useRef(0);

  async function perguntar(historico: Message[]) {
    const id = ++execucao.current;
    const respostaId = novoId();
    let texto = "";

    setBusy(true);
    setMessages([...historico, { id: respostaId, role: "tutor", text: "" }]);

    for await (const trecho of tutor.reply(historico)) {
      if (execucao.current !== id) return; // conversa foi reiniciada
      texto += trecho;
      setMessages([...historico, { id: respostaId, role: "tutor", text: texto }]);
    }
    if (execucao.current === id) setBusy(false);
  }

  // A conversa começa sozinha: a tutora se apresenta
  useEffect(() => {
    if (iniciou.current) return;
    iniciou.current = true;
    perguntar([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    fimRef.current?.scrollIntoView({ block: "end" });
  }, [messages]);

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    const texto = input.trim();
    if (!texto || busy) return;
    setInput("");
    perguntar([...messages, { id: novoId(), role: "user", text: texto }]);
  }

  function anexar(e: React.ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    e.target.value = "";
    if (!arquivo || busy) return;
    perguntar([
      ...messages,
      { id: novoId(), role: "user", text: `📎 ${arquivo.name}` },
    ]);
  }

  function encerrar() {
    execucao.current++;
    setBusy(false);
    setInput("");
    perguntar([]);
  }

  return (
    <main className="flex h-dvh flex-col bg-white text-neutral-900">
      <header className="flex justify-center pb-4 pt-8">
        <div
          aria-hidden="true"
          className={`size-24 rounded-full shadow-[0_8px_30px_rgba(91,124,240,0.35)] ${
            busy ? "animate-pulse" : ""
          }`}
          style={{
            background:
              "radial-gradient(ellipse at 50% 0%, #5b7cf0 0%, #7f98f4 40%, #b9c6fa 75%, #d3dbfc 100%)",
          }}
        />
      </header>

      <div className="flex-1 overflow-y-auto px-4">
        <div className="mx-auto max-w-2xl space-y-5 pb-4">
          {messages.map((m) =>
            m.role === "tutor" ? (
              <p
                key={m.id}
                className="max-w-[40rem] whitespace-pre-wrap text-[15px] leading-relaxed"
              >
                {m.text || <span className="text-neutral-400">...</span>}
              </p>
            ) : (
              <div key={m.id} className="flex justify-end">
                <p className="max-w-[85%] whitespace-pre-wrap rounded-2xl bg-blue-50 px-4 py-2 text-[15px] leading-relaxed">
                  {m.text}
                </p>
              </div>
            )
          )}
          <div ref={fimRef} />
        </div>
      </div>

      <form
        onSubmit={enviar}
        className="px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]"
      >
        <div className="mx-auto flex max-w-2xl items-center gap-2 rounded-full border border-neutral-200 bg-white py-2 pl-4 pr-2 shadow-sm focus-within:border-blue-400">
          <input
            ref={arquivoRef}
            type="file"
            className="hidden"
            onChange={anexar}
          />
          <button
            type="button"
            aria-label="Anexar arquivo"
            onClick={() => arquivoRef.current?.click()}
            className="flex size-9 shrink-0 items-center justify-center rounded-full text-neutral-800 hover:bg-neutral-100"
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>

          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Digite"
            aria-label="Mensagem"
            autoComplete="off"
            className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-neutral-400"
          />

          <button
            type="button"
            aria-label={micOn ? "Desativar microfone" : "Ativar microfone"}
            aria-pressed={micOn}
            onClick={() => setMicOn((v) => !v)}
            className={`flex size-10 shrink-0 items-center justify-center rounded-full ${
              micOn ? "bg-blue-100 text-blue-600" : "bg-neutral-100 text-neutral-700"
            } hover:brightness-95`}
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="9" y="3" width="6" height="11" rx="3" />
              <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
              {!micOn && <path d="M4 4l16 16" />}
            </svg>
          </button>

          <button
            type="button"
            aria-label="Encerrar conversa"
            onClick={encerrar}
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
