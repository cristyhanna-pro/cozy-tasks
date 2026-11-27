"use client";

import { useUser } from "@/hooks/use-user";
import { usePathname } from "next/navigation";

const PAGE_TITLES: Record<string, string> = {
  "/dashboard": "Início",
  "/tasks": "Tarefas",
  "/kanban": "Kanban",
  "/settings": "Configurações",
};

export function TopBar() {
  const pathname = usePathname();
  const { user } = useUser();

  const title =
    Object.entries(PAGE_TITLES).find(([key]) =>
      pathname === key || pathname.startsWith(key + "/")
    )?.[1] ?? "Cozy Tasks";

  return (
    <header className="md:hidden sticky top-0 z-10 flex items-center justify-between h-14 px-4 bg-parchment-100/90 backdrop-blur-sm border-b border-parchment-200">
      <h1 className="font-philosophical text-xl text-primary-700 font-light tracking-wide">
        {title}
      </h1>

      {user && (
        <div
          className="w-8 h-8 rounded-full overflow-hidden shrink-0"
          aria-label={user.user_metadata?.full_name ?? user.email ?? "Usuário"}
        >
          {user.user_metadata?.avatar_url ? (
            <img
              src={user.user_metadata.avatar_url}
              alt=""
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-secondary-300 flex items-center justify-center">
              <span className="font-ui text-xs text-primary-700 font-semibold">
                {(user.email ?? "U")[0].toUpperCase()}
              </span>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
