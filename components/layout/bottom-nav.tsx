"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, CheckSquare, CalendarDays, Package, Settings } from "lucide-react";
import { clsx } from "clsx";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Início",     icon: LayoutDashboard },
  { href: "/tasks",     label: "Tarefas",    icon: CheckSquare },
  { href: "/calendar",  label: "Calendário", icon: CalendarDays },
  { href: "/estoque",   label: "Estoque",    icon: Package },
  { href: "/settings",  label: "Config",     icon: Settings },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      className="fixed bottom-0 inset-x-0 md:hidden flex items-center justify-around px-2 animate-slide-up"
      style={{
        paddingBottom: "max(env(safe-area-inset-bottom), 8px)",
        background: "var(--surface)",
        borderTop: "1px solid var(--border)",
      }}
      aria-label="Navegação principal"
    >
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(href + "/");
        return (
          <Link
            key={href}
            href={href}
            className="flex flex-col items-center justify-center gap-1 min-w-[56px] h-14 transition-all"
            style={{
              color: active ? "var(--accent)" : "var(--ink-3)",
              textDecoration: "none",
              borderTop: active ? "2px solid var(--accent)" : "2px solid transparent",
            }}
            aria-current={active ? "page" : undefined}
          >
            <Icon size={18} strokeWidth={active ? 2 : 1.5} />
            <span style={{
              fontFamily: "var(--font-mono)",
              fontSize: "9px",
              fontWeight: active ? 600 : 400,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              lineHeight: 1,
            }}>
              {label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
