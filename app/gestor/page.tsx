
import { Suspense } from "react";
import UserBar from "@/components/user-bar";
import { requireRole } from "@/lib/auth/session";
import { companyName } from "@/lib/data";
import { formatarData, relatorioDeAlunos } from "@/lib/training/relatorio";

const corSituacao = {
  "Concluiu": "text-green-700",
  "Em andamento": "text-blue-700",
  "Não iniciou": "text-neutral-500",
} as const;

export default function GestorPage() {
  return (
    <Suspense fallback={<p className="p-8">Carregando painel do gestor...</p>}>
      <GestorContent />
    </Suspense>
  );
}

async function GestorContent() {
  const user = await requireRole("gestor");

  // Só enxerga alunos da própria empresa.
  const linhas = relatorioDeAlunos(user);
  const concluiram = linhas.filter((l) => l.situacao === "Concluiu").length;

  return (
    <div className="min-h-dvh bg-white text-neutral-900">
      <main className="mx-auto max-w-3xl px-4 py-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold">Painel do gestor</h1>
            <p className="mt-1 text-sm text-neutral-500">
              {companyName(user.companyId)}
            </p>
          </div>
          <UserBar user={user} />
        </div>

        <div className="mb-3 mt-10 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-medium">
            Alunos ({linhas.length}), {concluiram} com a trilha concluída
          </h2>
          <a
            href="/gestor/exportar"
            className="rounded-full border border-neutral-300 px-4 py-1.5 text-sm font-medium hover:bg-neutral-50"
          >
            Exportar CSV
          </a>
        </div>

        <ul className="divide-y divide-neutral-200 rounded-xl border border-neutral-200">
          {linhas.map((l) => {
            const pct = l.total
              ? Math.round((l.aprovados / l.total) * 100)
              : 0;

            return (
              <li key={l.aluno.id} className="px-4 py-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-medium">
                      {l.aluno.name}
                    </p>
                    <p className="truncate text-sm text-neutral-500">
                      {l.aluno.email}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 text-sm font-medium ${corSituacao[l.situacao]}`}
                  >
                    {l.situacao}
                  </span>
                </div>

                <div className="mt-3 h-2 rounded-full bg-neutral-100">
                  <div
                    className="h-2 rounded-full bg-[#5b7cf0]"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <p className="mt-2 text-sm text-neutral-600">
                  {l.aprovados} de {l.total} módulos aprovados. Última atividade:{" "}
                  {formatarData(l.ultimaAtividade)}
                </p>

                <p className="mt-1 text-xs text-neutral-500">
                  Melhor nota por módulo:{" "}
                  {l.itens
                    .map(
                      (i) =>
                        `M${i.ordem} ${
                          i.melhorNota === null ? "-" : `${i.melhorNota}%`
                        }`
                    )
                    .join("   ")}
                </p>
              </li>
            );
          })}
        </ul>
      </main>
    </div>
  );
}
