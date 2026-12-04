"use client";

import { useState } from "react";
import Image from "next/image";

export default function LoginPage() {
  const [showForm, setShowForm] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError("Informe seu usuário e sua senha para continuar.");
      return;
    }
    // Aqui entra seu login real: fetch("/api/auth/login", ...)
    alert(`Login: ${username}`);
  }

  return (
    <main className="flex min-h-screen w-full bg-white font-sans">
      {/* ESQUERDA - IMAGEM */}
      <section className="relative hidden w-[66%] shrink-0 overflow-hidden lg:block">
        <Image
          src="/login-bg.jpg"
          alt="Equipe clínica em treinamento"
          fill
          priority
          className="object-cover"
          sizes="66vw"
        />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-32 bg-gradient-to-r from-transparent to-white/60" />
        <div className="absolute bottom-6 left-6">
          <span className="rounded-full bg-white/80 px-4 py-2 text-[13px] font-medium text-slate-700 shadow-sm backdrop-blur">
            Pesquisa Clínica • Treinamento • Qualidade &amp; Segurança do Paciente
          </span>
        </div>
      </section>

      {/* DIREITA - PAINEL */}
      <section className="flex w-full flex-col justify-center px-6 py-10 sm:px-10 lg:w-[34%] lg:shrink-0 lg:px-12 xl:px-16">
        <div className="w-full max-w-[360px]">
          <div className="mb-8 flex h-14 w-14 items-center justify-center rounded-full bg-[#4F7CFF] shadow-md">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M12 3L1 8l11 5 11-5L12 3z" fill="white" />
              <path d="M5 10.5V16c0 1.5 3.1 3 7 3s7-1.5 7-3v-5.5L12 13 5 10.5z" fill="white" opacity="0.9" />
              <path d="M23 8v6" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </div>

          <h1 className="text-[40px] font-bold leading-[1.05] tracking-tight text-slate-900">
            Treinamento em
            <br />
            Pesquisa Clínica
          </h1>

          <p className="mt-4 text-[15px] leading-relaxed text-slate-500">
            Entre com a conta da sua empresa para continuar o seu treinamento.
          </p>

          {!showForm && (
            <button
              type="button"
              onClick={() => setShowForm(true)}
              className="mt-8 flex h-[52px] w-full items-center justify-center rounded-full bg-[#4F7CFF] text-[15px] font-semibold text-white shadow-sm transition hover:bg-[#3E68E0] active:scale-[0.99]"
            >
              Entrar com a conta da empresa
            </button>
          )}

          {showForm && (
            <form onSubmit={handleSubmit} className="mt-8 w-full">
              <label className="mb-2 block text-[13px] font-medium text-slate-700">
                Nome de usuário ou e-mail
              </label>
              <input
                autoFocus
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="nome.sobrenome@empresa.com.br"
                className="h-[52px] w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-[14px] text-slate-900 shadow-none outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-[#4F7CFF] focus:bg-white focus:ring-4 focus:ring-[#4F7CFF]/15"
              />

              <label className="mb-2 mt-5 block text-[13px] font-medium text-slate-700">Senha</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-[52px] w-full rounded-xl border border-slate-200 bg-slate-50 px-4 pr-20 text-[14px] text-slate-900 shadow-none outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-[#4F7CFF] focus:bg-white focus:ring-4 focus:ring-[#4F7CFF]/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[13px] font-medium text-slate-500 hover:text-[#4F7CFF]"
                >
                  {showPassword ? "Ocultar" : "Mostrar"}
                </button>
              </div>

              <div className="mt-3 flex items-center justify-between">
                <label className="flex cursor-pointer items-center gap-2 text-[13px] text-slate-500">
                  <input type="checkbox" className="h-4 w-4 rounded accent-[#4F7CFF]" />
                  Lembrar de mim
                </label>
                <button type="button" className="text-[13px] font-medium text-[#4F7CFF] hover:underline">
                  Esqueci minha senha?
                </button>
              </div>

              {error && (
                <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-[13px] text-red-600">{error}</p>
              )}

              <button
                type="submit"
                className="mt-5 flex h-[52px] w-full items-center justify-center rounded-full bg-[#4F7CFF] text-[15px] font-semibold text-white shadow-sm transition hover:bg-[#3E68E0]"
              >
                Entrar
              </button>

              <button
                type="button"
                onClick={() => { setShowForm(false); setError(""); }}
                className="mt-3 w-full text-center text-[13px] font-medium text-slate-500 hover:text-slate-700"
              >
                ← Voltar
              </button>
            </form>
          )}

          <p className="mt-5 text-[12.5px] leading-relaxed text-slate-400">
            Acesso restrito a colaboradores autorizados • Ambiente seguro
          </p>

          <div className="mt-10 border-t border-slate-100 pt-5">
            <p className="text-[12px] text-slate-400">© Treinamento em Pesquisa Clínica</p>
          </div>
        </div>
      </section>
    </main>
  );
}