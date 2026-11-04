import Chat from "@/components/chat";
import UserBar from "@/components/user-bar";
import { requireRole } from "@/lib/auth/session";

// Entrada do aluno: cai direto na conversa com a tutora.
// Gestor e administrador são enviados para os seus painéis.
export default async function Home() {
  const user = await requireRole("aluno");

  return (
    <div className="relative">
      <div className="absolute right-4 top-4 z-10">
        <UserBar user={user} />
      </div>
      <Chat />
    </div>
  );
}
