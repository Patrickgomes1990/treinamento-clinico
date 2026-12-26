
import { Suspense } from "react";
import UserBar from "@/components/user-bar";
import { requireRole } from "@/lib/auth/session";
import { companiesVisibleTo, usersVisibleTo } from "@/lib/data";

export default function AdminPage() {
  return (
    <Suspense fallback={<p className="p-8">Carregando administração...</p>}>
      <AdminContent />
    </Suspense>
  );
}

async function AdminContent() {
  const user = await requireRole("admin");
  const empresas = companiesVisibleTo(user);
  const todos = usersVisibleTo(user);

  return (
    <div className="min-h-dvh bg-white text-neutral-900">
      <main className="mx-auto max-w-3xl px-4 py-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold">
              Administração da plataforma
            </h1>
            <p className="mt-1 text-sm text-neutral-500">
              {empresas.length} empresas clientes, {todos.length} usuários
            </p>
          </div>
          <UserBar user={user} />
        </div>

        <div className="mt-10 space-y-8">
          {empresas.map((e) => {
            const doGrupo = todos.filter((u) => u.companyId === e.id);
            return (
              <section key={e.id}>
                <h2 className="mb-3 text-base font-medium">
                  {e.name} ({doGrupo.length})
                </h2>
                <ul className="divide-y divide-neutral-200 rounded-xl border border-neutral-200">
                  {doGrupo.map((u) => (
                    <li
                      key={u.id}
                      className="flex items-center justify-between gap-3 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[15px] font-medium">
                          {u.name}
                        </p>
                        <p className="truncate text-sm text-neutral-500">
                          {u.email}
                        </p>
                      </div>
                      <span className="shrink-0 text-sm text-neutral-600">
                        {u.role === "gestor" ? "Gestor" : "Aluno"}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      </main>
    </div>
  );
}
