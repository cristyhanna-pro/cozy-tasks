"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, CheckSquare, CalendarDays, Settings } from "lucide-react";
import { clsx } from "clsx";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Início",     icon: LayoutDashboard },
  { href: "/tasks",     label: "Tarefas",    icon: CheckSquare },
  { href: "/calendar",  label: "Calendário", icon: CalendarDays },
  { href: "/settings",  label: "Config",     icon: Settings },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      className="ardosia-nav fixed bottom-0 inset-x-0 md:hidden flex items-center justify-around px-2 animate-slide-up"
      style={{
        paddingBottom: "max(env(safe-area-inset-bottom), 8px)",
        background: "radial-gradient(circle at 50% 100%, #778796 0%, #52616E 100%)",
        borderTop: "1px solid rgba(242, 236, 225, 0.18)",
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
              color: active ? "#F2ECE1" : "rgba(242, 236, 225, 0.4)",
              textDecoration: "none",
              borderTop: active ? "2px solid #F2ECE1" : "2px solid transparent",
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
