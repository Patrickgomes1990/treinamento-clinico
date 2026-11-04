import { signOut } from "@/lib/auth/actions";
import { companyName } from "@/lib/data";
import type { User } from "@/lib/auth/types";

export default function UserBar({ user }: { user: User }) {
  return (
    <div className="flex items-center gap-2 text-sm text-neutral-600">
      <span className="hidden sm:inline">
        {user.name}
        {user.companyId ? `, ${companyName(user.companyId)}` : ""}
      </span>
      <form action={signOut}>
        <button
          type="submit"
          className="rounded-full px-3 py-1.5 text-neutral-800 hover:bg-neutral-100"
        >
          Sair
        </button>
      </form>
    </div>
  );
}
