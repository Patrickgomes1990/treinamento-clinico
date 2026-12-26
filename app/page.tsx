
import { Suspense } from "react";
import Chat from "@/components/chat";
import UserBar from "@/components/user-bar";
import { requireRole } from "@/lib/auth/session";
import { trilhaDoAluno } from "@/lib/training/service";
import { connection } from "next/server";

// Entrada do aluno: cai direto na conversa com a tutora.
export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-sm text-neutral-500">
          Carregando sua área de treinamento...
        </div>
      }
    >
      <HomeContent />
      
    </Suspense>
  );
}

async function HomeContent() {
  await connection();
  const user = await requireRole("aluno");
  const trilha = trilhaDoAluno(user);

  return (
    <div className="relative">
      <div className="absolute right-4 top-4 z-10">
        <UserBar user={user} />
      </div>
      <Chat nome={user.name} trilhaInicial={trilha} />
    </div>
  );
}
