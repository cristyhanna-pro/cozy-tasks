"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Home, CheckSquare, Calendar, Package, Settings, ArrowRight, Hash, Images, Trophy } from "lucide-react";
import { useTasks } from "@/hooks/use-tasks";
import { clsx } from "clsx";

type Item = {
  id: string;
  label: string;
  sub?: string;
  icon: React.ReactNode;
  action: () => void;
  group: "nav" | "task";
};

const NAV_ITEMS = [
  { id: "nav-home",     label: "Início",    icon: <Home size={14} />,        href: "/dashboard" },
  { id: "nav-tasks",    label: "Tarefas",   icon: <CheckSquare size={14} />, href: "/tasks" },
  { id: "nav-calendar", label: "Calendário",icon: <Calendar size={14} />,    href: "/calendar" },
  { id: "nav-estoque",  label: "Estoque",   icon: <Package size={14} />,     href: "/estoque" },
  { id: "nav-mural",    label: "Mural",     icon: <Images size={14} />,      href: "/mural" },
  { id: "nav-conquistas", label: "Conquistas", icon: <Trophy size={14} />, href: "/conquistas" },
  { id: "nav-settings", label: "Config",    icon: <Settings size={14} />,    href: "/settings" },
];

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const { data: tasks = [] } = useTasks();

  const toggle = useCallback(() => {
    setOpen(o => {
      if (!o) { setQuery(""); setActiveIndex(0); }
      return !o;
    });
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        toggle();
      }
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 50);
  }, [open]);

  const q = query.toLowerCase().trim();

  const items: Item[] = [
    ...NAV_ITEMS
      .filter(n => !q || n.label.toLowerCase().includes(q))
      .map(n => ({
        id: n.id,
        label: n.label,
        icon: n.icon,
        group: "nav" as const,
        action: () => { router.push(n.href); setOpen(false); },
      })),
    ...tasks
      .filter(t => t.status !== "done" && (!q || t.title.toLowerCase().includes(q)))
      .slice(0, 5)
      .map(t => ({
        id: t.id,
        label: t.title,
        sub: t.due_date ? t.due_date.slice(0, 10) : undefined,
        icon: <Hash size={14} />,
        group: "task" as const,
        action: () => { router.push("/tasks"); setOpen(false); },
      })),
  ];

  useEffect(() => { setActiveIndex(0); }, [query]);

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex(i => Math.min(i + 1, items.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex(i => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      items[activeIndex]?.action();
    }
  }

  const GROUP_LABEL: Record<string, string> = {
    nav: "Navegar",
    task: "Tarefas",
  };

  let lastGroup = "";

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-[60] bg-black/25 backdrop-blur-[2px]"
            onClick={() => setOpen(false)}
          />

          {/* Panel */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -8 }}
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
            className="fixed left-1/2 z-[61] w-full"
            style={{
              top: "15vh",
              maxWidth: "560px",
              transform: "translateX(-50%)",
            }}
          >
            <div
              className="overflow-hidden"
              style={{
                background: "#FAF7F2",
                border: "1px solid #D8D1C5",
                borderRadius: "2px",
                boxShadow: "0 24px 64px rgba(38,43,48,0.18)",
              }}
            >
              {/* Search input */}
              <div
                className="flex items-center gap-3 px-4 py-3.5"
                style={{ borderBottom: "1px solid #D8D1C5" }}
              >
                <Search size={16} style={{ color: "#6E7D8B", flexShrink: 0 }} />
                <input
                  ref={inputRef}
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  onKeyDown={onKeyDown}
                  placeholder="Buscar tarefas, projetos, páginas..."
                  className="flex-1 outline-none bg-transparent"
                  style={{
                    fontFamily: "var(--font-ui)",
                    fontSize: "14px",
                    color: "#262B30",
                  }}
                />
                <span
                  className="shrink-0 px-2 py-0.5"
                  style={{
                    fontFamily: "var(--font-ui)",
                    fontSize: "9px",
                    letterSpacing: "0.1em",
                    color: "rgba(102,109,115,0.5)",
                    background: "#F4EFE6",
                    border: "1px solid #D8D1C5",
                    borderRadius: "2px",
                  }}
                >
                  ESC
                </span>
              </div>

              {/* Results */}
              <div className="max-h-72 overflow-y-auto py-1">
                {items.length === 0 && (
                  <p
                    className="px-4 py-6 text-center"
                    style={{ fontFamily: "var(--font-ui)", fontSize: "13px", color: "rgba(102,109,115,0.5)" }}
                  >
                    Nenhum resultado
                  </p>
                )}
                {items.map((item, i) => {
                  const showDivider = item.group !== lastGroup;
                  lastGroup = item.group;
                  return (
                    <div key={item.id}>
                      {showDivider && (
                        <div
                          className="px-4 pt-3 pb-1"
                          style={{ fontFamily: "var(--font-ui)", fontSize: "9px", fontWeight: 700, letterSpacing: "0.28em", textTransform: "uppercase", color: "rgba(102,109,115,0.4)" }}
                        >
                          {GROUP_LABEL[item.group]}
                        </div>
                      )}
                      <button
                        onClick={item.action}
                        onMouseEnter={() => setActiveIndex(i)}
                        className={clsx(
                          "w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors"
                        )}
                        style={{
                          background: i === activeIndex ? "rgba(110,125,139,0.08)" : "transparent",
                        }}
                      >
                        <span style={{ color: i === activeIndex ? "#6E7D8B" : "rgba(102,109,115,0.5)", flexShrink: 0 }}>
                          {item.icon}
                        </span>
                        <span
                          className="flex-1 truncate"
                          style={{ fontFamily: "var(--font-ui)", fontSize: "13px", color: "#262B30" }}
                        >
                          {item.label}
                        </span>
                        {item.sub && (
                          <span style={{ fontFamily: "var(--font-ui)", fontSize: "10px", color: "rgba(102,109,115,0.4)" }}>
                            {item.sub}
                          </span>
                        )}
                        {i === activeIndex && (
                          <ArrowRight size={12} style={{ color: "#6E7D8B", flexShrink: 0 }} />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Footer hint */}
              <div
                className="flex items-center justify-between px-4 py-2.5"
                style={{ borderTop: "1px solid #D8D1C5", background: "#F4EFE6" }}
              >
                <div className="flex items-center gap-3">
                  {[["↑↓", "navegar"], ["↵", "abrir"]].map(([key, label]) => (
                    <span key={key} className="flex items-center gap-1.5">
                      <kbd
                        style={{
                          fontFamily: "var(--font-ui)",
                          fontSize: "10px",
                          color: "#666D73",
                          background: "#FAF7F2",
                          border: "1px solid #D8D1C5",
                          borderRadius: "2px",
                          padding: "1px 5px",
                        }}
                      >
                        {key}
                      </kbd>
                      <span style={{ fontFamily: "var(--font-ui)", fontSize: "10px", color: "rgba(102,109,115,0.5)" }}>
                        {label}
                      </span>
                    </span>
                  ))}
                </div>
                <span
                  style={{
                    fontFamily: "var(--font-antonio)",
                    fontSize: "11px",
                    letterSpacing: "0.1em",
                    color: "rgba(110,125,139,0.4)",
                  }}
                >
                  COZY TASKS
                </span>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
