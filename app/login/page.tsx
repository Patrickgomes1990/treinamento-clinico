
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { companies, users } from "@/data/mock-db";
import { signInAs } from "@/lib/auth/actions";
import { auth, homeFor, modoOidc } from "@/lib/auth/session";
import type { Role } from "@/lib/auth/types";
import { connection } from "next/server";

const papel: Record<Role, string> = {
  aluno: "Aluno",
  gestor: "Gestor da empresa",
  admin: "Administrador",
};

const MENSAGENS: Record<string, string> = {
  negado: "O login foi cancelado ou negado.",
  "sessao-expirada": "A tentativa de login expirou. Tente entrar novamente.",
  "falha-login": "Não foi possível concluir o login. Tente novamente ou fale com o suporte.",
  indisponivel: "O serviço de login não está disponível agora. Tente novamente em instantes.",
  "sem-perfil":
    "Sua conta não tem um perfil de acesso (aluno, gestor ou administrador). Fale com o administrador da sua empresa.",
  "sem-empresa":
    "Sua conta não está associada a nenhuma empresa cadastrada. Fale com o administrador da sua empresa.",
  "empresa-ambigua":
    "Sua conta está associada a mais de uma empresa. Fale com o administrador da plataforma.",
};

function Orbe({ tamanho }: { tamanho: string }) {
  return (
    <div
      aria-hidden="true"
      className={`${tamanho} rounded-full shadow-[0_8px_30px_rgba(91,124,240,0.35)]`}
      style={{
        background:
          "radial-gradient(ellipse at 50% 0%, #5b7cf0 0%, #7f98f4 40%, #b9c6fa 75%, #d3dbfc 100%)",
      }}
    />
  );
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh flex items-center justify-center text-sm text-neutral-500">
          Carregando página de login...
        </div>
      }
    >
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string }>;
}) {
  await connection();
  const atual = await auth.currentUser();

  if (atual) redirect(homeFor(atual.role));

  const { erro } = await searchParams;
  const mensagem = erro ? MENSAGENS[erro] : undefined;

  const aviso = mensagem ? (
    <p
      role="alert"
      className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-relaxed text-red-800"
    >
      {mensagem}
    </p>
  ) : null;

  // Login real: um único botão, que leva ao Keycloak (SSO da empresa).
  if (modoOidc()) {
    return (
      <div className="min-h-dvh bg-white text-neutral-900">
        <main className="mx-auto max-w-md px-4 pb-12 pt-16">
          <div className="flex justify-center">
            <Orbe tamanho="size-24" />
          </div>
          <h1 className="mt-8 text-center text-xl font-semibold">
            Treinamento em Pesquisa Clínica
          </h1>
          <p className="mt-2 text-center text-sm leading-relaxed text-neutral-500">
            Entre com a conta da sua empresa para continuar o seu treinamento.
          </p>
          {aviso}
          <a
            href="/api/auth/login"
            className="mt-8 block rounded-full bg-[#5b7cf0] px-5 py-3 text-center text-[15px] font-medium text-white hover:brightness-110"
          >
            Entrar com a conta da empresa
          </a>
        </main>
      </div>
    );
  }

  // Login simulado (desenvolvimento sem Keycloak)
  const grupos = [
    ...companies.map((c) => ({
      titulo: c.name,
      usuarios: users.filter((u) => u.companyId === c.id),
    })),
    {
      titulo: "Plataforma",
      usuarios: users.filter((u) => u.companyId === null),
    },
  ];

  return (
    <div className="min-h-dvh bg-white text-neutral-900">
      <main className="mx-auto max-w-md px-4 pb-12 pt-10">
        <div className="flex justify-center">
          <Orbe tamanho="size-20" />
        </div>
        <h1 className="mt-6 text-center text-xl font-semibold">
          Treinamento em Pesquisa Clínica
        </h1>
        <p className="mt-2 text-center text-sm leading-relaxed text-neutral-500">
          Login simulado. Escolha um perfil para entrar como se tivesse vindo do login corporativo (SSO) da empresa.
        </p>
        {aviso}

        <div className="mt-8 space-y-6">
          {grupos.map((g) => (
            <section key={g.titulo}>
              <h2 className="mb-2 text-sm font-medium text-neutral-500">
                {g.titulo}
              </h2>
              <div className="space-y-2">
                {g.usuarios.map((u) => (
                  <form key={u.id} action={signInAs}>
                    <input type="hidden" name="userId" value={u.id} />
                    <button
                      type="submit"
                      className="flex w-full items-center justify-between gap-3 rounded-xl border border-neutral-200 px-4 py-3 text-left hover:border-blue-400 hover:bg-blue-50"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-[15px] font-medium">
                          {u.name}
                        </span>
                        <span className="block truncate text-sm text-neutral-500">
                          {u.email}
                        </span>
                      </span>
                      <span className="shrink-0 text-sm text-neutral-600">
                        {papel[u.role]}
                      </span>
                    </button>
                  </form>
                ))}
              </div>
            </section>
          ))}
        </div>
      </main>
    </div>
  );
}
