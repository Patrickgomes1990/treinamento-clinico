import { redirect } from "next/navigation";
import { companies, users } from "@/data/mock-db";
import { signInAs } from "@/lib/auth/actions";
import { auth, homeFor } from "@/lib/auth/session";
import type { Role } from "@/lib/auth/types";

const papel: Record<Role, string> = {
  aluno: "Aluno",
  gestor: "Gestor da empresa",
  admin: "Administrador",
};

export default async function LoginPage() {
  const atual = await auth.currentUser();
  if (atual) redirect(homeFor(atual.role));

  const grupos = [
    ...companies.map((c) => ({
      titulo: c.name,
      usuarios: users.filter((u) => u.companyId === c.id),
    })),
    { titulo: "Plataforma", usuarios: users.filter((u) => u.companyId === null) },
  ];

  return (
    <div className="min-h-dvh bg-white text-neutral-900">
      <main className="mx-auto max-w-md px-4 pb-12 pt-10">
        <div className="flex justify-center">
          <div
            aria-hidden="true"
            className="size-20 rounded-full shadow-[0_8px_30px_rgba(91,124,240,0.35)]"
            style={{
              background:
                "radial-gradient(ellipse at 50% 0%, #5b7cf0 0%, #7f98f4 40%, #b9c6fa 75%, #d3dbfc 100%)",
            }}
          />
        </div>

        <h1 className="mt-6 text-center text-xl font-semibold">
          Treinamento em Pesquisa Clínica
        </h1>
        <p className="mt-2 text-center text-sm leading-relaxed text-neutral-500">
          Login simulado. Escolha um perfil para entrar como se tivesse vindo do
          login corporativo (SSO) da empresa.
        </p>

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
