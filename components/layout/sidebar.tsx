"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, CheckSquare, CalendarDays, Package, Settings, LogOut, Images } from "lucide-react";
import { signOut } from "@/actions/auth";
import { useUser } from "@/hooks/use-user";
import { clsx } from "clsx";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Início",     icon: LayoutDashboard },
  { href: "/tasks",     label: "Tarefas",    icon: CheckSquare },
  { href: "/calendar",  label: "Calendário", icon: CalendarDays },
  { href: "/estoque",   label: "Estoque",    icon: Package },
  { href: "/mural",     label: "Mural",      icon: Images },
  { href: "/settings",  label: "Config",     icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  const { user } = useUser();
  const firstName = user?.user_metadata?.full_name?.split(" ")[0] ?? user?.email?.split("@")[0] ?? "você";

  return (
    <aside
      className="ardosia-nav hidden md:flex flex-col w-56 min-h-screen shrink-0"
      style={{ background: "var(--surface)", borderRight: "1px solid var(--divider)" }}
    >
      {/* Logo */}
      <div
        className="px-5 pt-6 pb-5"
        style={{ borderBottom: "1px solid var(--divider)" }}
      >
        <span
          style={{
            fontFamily: "var(--font-display)",
            fontWeight: 800,
            fontSize: "17px",
            letterSpacing: "0.22em",
            textTransform: "uppercase",
            color: "var(--ink)",
            display: "block",
            lineHeight: 1,
          }}>
          Cozy Tasks
        </span>
        <span style={{
          fontFamily: "var(--font-mono)",
          fontSize: "9px",
          letterSpacing: "0.18em",
          textTransform: "uppercase",
          color: "var(--ink-3)",
          display: "block",
          marginTop: "5px",
        }}>
          Sistema de Execução
        </span>
      </div>

      {/* Nav */}
      <nav className="flex-1 flex flex-col py-3" aria-label="Navegação principal">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              className={clsx(
                "relative flex items-center gap-3 px-5 py-3 transition-all duration-150",
                !active && "hover:bg-black/5"
              )}
              style={{
                borderLeft: active ? `2px solid var(--accent)` : "2px solid transparent",
                color: active ? "var(--accent)" : "var(--ink-3)",
                fontFamily: "var(--font-body)",
                fontSize: "13px",
                fontWeight: active ? 600 : 400,
                textDecoration: "none",
                letterSpacing: active ? "0.02em" : "0",
              }}
              aria-current={active ? "page" : undefined}
            >
              <Icon size={16} strokeWidth={active ? 2 : 1.5} />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Divider */}
      <div
        className="mx-5 mb-3"
        style={{ height: "1px", background: "var(--divider)" }}
      />

      {/* User + sign-out */}
      <div className="px-5 pb-5 space-y-2">
        {user && (
          <div className="flex items-center gap-3 py-2">
            {user.user_metadata?.avatar_url ? (
              <img
                src={user.user_metadata.avatar_url}
                alt=""
                className="w-7 h-7 object-cover shrink-0"
                style={{ borderRadius: "50%", border: "1px solid var(--border)" }}
              />
            ) : (
              <div
                className="w-7 h-7 flex items-center justify-center shrink-0"
                style={{ background: "var(--surface-2)", borderRadius: "50%", border: "1px solid var(--border)" }}
              >
                <span style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "11px",
                  color: "var(--ink-2)",
                  fontWeight: 500,
                }}>
                  {(user.email ?? "U")[0].toUpperCase()}
                </span>
              </div>
            )}
            <div className="flex-1 min-w-0">
              <span style={{
                fontFamily: "var(--font-body)",
                fontSize: "12px",
                fontWeight: 500,
                color: "var(--ink)",
                display: "block",
              }} className="truncate">
                {firstName}
              </span>
              <span style={{
                fontFamily: "var(--font-mono)",
                fontSize: "9px",
                color: "var(--ink-3)",
                display: "block",
                letterSpacing: "0.06em",
              }} className="truncate">
                {user.email}
              </span>
            </div>
          </div>
        )}

        <form action={signOut} className="w-full">
          <button
            type="submit"
            className="w-full flex items-center gap-3 py-2 transition-opacity hover:opacity-70"
            style={{
              borderLeft: "2px solid transparent",
              color: "var(--ink-3)",
              fontFamily: "var(--font-body)",
              fontSize: "12px",
              paddingLeft: "0",
            }}
          >
            <LogOut size={14} strokeWidth={1.5} />
            Sair
          </button>
        </form>
      </div>
    </aside>
  );
}
