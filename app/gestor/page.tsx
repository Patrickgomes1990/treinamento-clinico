import UserBar from "@/components/user-bar";
import { requireRole } from "@/lib/auth/session";
import { companyName, usersVisibleTo } from "@/lib/data";

export default async function GestorPage() {
  const user = await requireRole("gestor");
  // Só enxerga alunos da própria empresa (filtro feito em lib/data.ts)
  const alunos = usersVisibleTo(user).filter((u) => u.role === "aluno");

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

        <h2 className="mb-3 mt-10 text-base font-medium">
          Alunos ({alunos.length})
        </h2>
        <ul className="divide-y divide-neutral-200 rounded-xl border border-neutral-200">
          {alunos.map((a) => (
            <li key={a.id} className="px-4 py-3">
              <p className="text-[15px] font-medium">{a.name}</p>
              <p className="text-sm text-neutral-500">{a.email}</p>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-neutral-500">
          Nas próximas etapas, esta lista ganha progresso, notas e certificados.
        </p>
      </main>
    </div>
  );
}
