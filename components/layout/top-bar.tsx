"use client";

import { useUser } from "@/hooks/use-user";
import { usePathname } from "next/navigation";

const PAGE_TITLES: Record<string, string> = {
  "/dashboard": "Início",
  "/tasks": "Tarefas",
  "/calendar": "Calendário",
  "/estoque": "Estoque",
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
    <header
      className="md:hidden sticky top-0 z-10 flex items-center justify-between h-14 px-4"
      style={{
        background: "rgba(254,253,251,0.92)",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
        borderBottom: "1px solid var(--border)",
      }}
    >
      <h1 style={{
        fontFamily: "var(--font-display)",
        fontWeight: 800,
        fontSize: "20px",
        textTransform: "uppercase",
        letterSpacing: "0.08em",
        color: "var(--ink)",
      }}>
        {title}
      </h1>

      {user && (
        <div
          className="w-8 h-8 overflow-hidden shrink-0"
          style={{ borderRadius: "var(--radius-full)" }}
          aria-label={user.user_metadata?.full_name ?? user.email ?? "Usuário"}
        >
          {user.user_metadata?.avatar_url ? (
            <img
              src={user.user_metadata.avatar_url}
              alt=""
              className="w-full h-full object-cover"
            />
          ) : (
            <div
              className="w-full h-full flex items-center justify-center"
              style={{ background: "var(--accent-bg)" }}
            >
              <span style={{
                fontFamily: "var(--font-body)",
                fontSize: "12px",
                color: "var(--accent)",
                fontWeight: 600,
              }}>
                {(user.email ?? "U")[0].toUpperCase()}
              </span>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
