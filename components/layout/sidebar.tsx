"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  CheckSquare,
  Columns3,
  Settings,
  LogOut,
} from "lucide-react";
import { signOut } from "@/actions/auth";
import { useUser } from "@/hooks/use-user";
import { clsx } from "clsx";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Início", icon: LayoutDashboard },
  { href: "/tasks", label: "Tarefas", icon: CheckSquare },
  { href: "/kanban", label: "Kanban", icon: Columns3 },
  { href: "/settings", label: "Config", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  const { user } = useUser();

  return (
    <aside className="hidden md:flex flex-col w-60 min-h-screen bg-white border-r border-parchment-200 px-4 py-6 gap-6">
      {/* Logo */}
      <div className="flex items-center gap-3 px-2">
        <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-primary-700 text-white shrink-0">
          <span className="font-philosophical text-lg font-light leading-none">C</span>
        </div>
        <span className="font-philosophical text-xl text-primary-700 font-light tracking-wide">
          Cozy Tasks
        </span>
      </div>

      {/* Nav */}
      <nav className="flex-1 flex flex-col gap-1" aria-label="Navegação principal">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              className={clsx(
                "flex items-center gap-3 px-3 py-2.5 rounded-xl font-ui text-sm font-medium transition-colors",
                active
                  ? "bg-primary-700 text-white"
                  : "text-warm-900/60 hover:bg-parchment-100 hover:text-warm-900"
              )}
              aria-current={active ? "page" : undefined}
            >
              <Icon size={18} strokeWidth={1.75} />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* User + sign-out */}
      <div className="border-t border-parchment-200 pt-4 space-y-3">
        {user && (
          <div className="flex items-center gap-3 px-2">
            {user.user_metadata?.avatar_url ? (
              <img
                src={user.user_metadata.avatar_url}
                alt=""
                className="w-8 h-8 rounded-full object-cover shrink-0"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-secondary-300 flex items-center justify-center shrink-0">
                <span className="font-ui text-xs text-primary-700 font-semibold">
                  {(user.email ?? "U")[0].toUpperCase()}
                </span>
              </div>
            )}
            <span className="font-body text-xs text-warm-900/60 truncate">
              {user.user_metadata?.full_name ?? user.email}
            </span>
          </div>
        )}

        <form action={signOut} className="w-full">
          <button
            type="submit"
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl font-ui text-sm text-warm-900/40 hover:text-danger hover:bg-danger/5 transition-colors"
          >
            <LogOut size={16} strokeWidth={1.75} />
            Sair
          </button>
        </form>
      </div>
    </aside>
  );
}
