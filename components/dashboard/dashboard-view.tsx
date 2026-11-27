"use client";

import { useMemo } from "react";
import { motion, cubicBezier } from "framer-motion";

const ease = cubicBezier(0.25, 0.46, 0.45, 0.94);
import { CheckCircle2, Clock, CalendarDays, Flame } from "lucide-react";
import { format, isToday, isFuture, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useTasks } from "@/hooks/use-tasks";
import { useUser } from "@/hooks/use-user";
import { Skeleton } from "@/components/ui/skeleton";

const QUOTES = [
  { text: "A mente que se expande para uma nova ideia nunca volta ao seu tamanho original.", author: "Oliver Wendell Holmes" },
  { text: "Disciplina é a ponte entre metas e realizações.", author: "Jim Rohn" },
  { text: "Ordem é a primeira lei do paraíso.", author: "Alexander Pope" },
  { text: "Conhece-te a ti mesmo, e conhecerás o universo e os deuses.", author: "Sócrates" },
  { text: "Tudo aquilo que somos é resultado do que pensamos.", author: "Buda" },
  { text: "O começo é a parte mais importante de qualquer trabalho.", author: "Platão" },
  { text: "A inteligência é a capacidade de adaptar-se à mudança.", author: "Stephen Hawking" },
];

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
};

const fadeUp = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease } },
};

function greeting(name: string) {
  const hour = new Date().getHours();
  const salutation = hour < 12 ? "Bom dia" : hour < 18 ? "Boa tarde" : "Boa noite";
  const firstName = name.split(" ")[0];
  return `${salutation}, ${firstName}`;
}

export function DashboardView() {
  const { data: tasks, isLoading } = useTasks();
  const { user } = useUser();

  const displayName = user?.user_metadata?.full_name ?? user?.email?.split("@")[0] ?? "você";
  const today = new Date();
  const dateLabel = format(today, "EEEE, dd 'de' MMMM", { locale: ptBR });
  const quote = QUOTES[today.getDate() % QUOTES.length];

  const stats = useMemo(() => {
    if (!tasks) return null;
    const pending = tasks.filter((t) => t.status === "todo" || t.status === "in_progress");
    const dueToday = tasks.filter((t) => t.due_date && isToday(parseISO(t.due_date)) && t.status !== "done");
    const doneToday = tasks.filter((t) => t.status === "done" && isToday(parseISO(t.updated_at)));
    const urgent = tasks.filter((t) => t.priority === "urgent" && t.status !== "done");
    return { pending, dueToday, doneToday, urgent };
  }, [tasks]);

  const upcoming = useMemo(() => {
    if (!tasks) return [];
    return tasks
      .filter((t) => t.due_date && (isToday(parseISO(t.due_date)) || isFuture(parseISO(t.due_date))) && t.status !== "done")
      .sort((a, b) => a.due_date!.localeCompare(b.due_date!))
      .slice(0, 4);
  }, [tasks]);

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-8">
      {/* Greeting */}
      <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-1">
        <motion.p variants={fadeUp} className="font-ui text-xs text-warm-900/40 uppercase tracking-widest">
          {dateLabel}
        </motion.p>
        <motion.h1 variants={fadeUp} className="font-philosophical text-3xl md:text-4xl text-primary-700 font-light">
          {greeting(displayName)}
        </motion.h1>
      </motion.div>

      {/* Daily quote */}
      <motion.blockquote
        variants={fadeUp}
        initial="hidden"
        animate="show"
        transition={{ delay: 0.15 }}
        className="quote-block"
      >
        <p className="font-philosophical text-base md:text-lg text-primary-700/75 italic leading-relaxed">
          &ldquo;{quote.text}&rdquo;
        </p>
        <footer className="mt-2 font-ui text-xs text-warm-900/40">— {quote.author}</footer>
      </motion.blockquote>

      {/* Stats grid */}
      {isLoading ? (
        <div className="grid grid-cols-2 gap-3">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-20" />)}
        </div>
      ) : stats && (
        <motion.div
          variants={stagger}
          initial="hidden"
          animate="show"
          transition={{ delayChildren: 0.2 }}
          className="grid grid-cols-2 gap-3"
        >
          <StatCard
            label="Pendentes"
            value={stats.pending.length}
            icon={<Clock size={18} />}
            color="text-primary-700 bg-primary-700/10"
          />
          <StatCard
            label="Para hoje"
            value={stats.dueToday.length}
            icon={<CalendarDays size={18} />}
            color="text-warning bg-warning/10"
          />
          <StatCard
            label="Concluídas hoje"
            value={stats.doneToday.length}
            icon={<CheckCircle2 size={18} />}
            color="text-success bg-success/10"
          />
          <StatCard
            label="Urgentes"
            value={stats.urgent.length}
            icon={<Flame size={18} />}
            color="text-danger bg-danger/10"
          />
        </motion.div>
      )}

      {/* Upcoming tasks */}
      {upcoming.length > 0 && (
        <section className="space-y-3">
          <p className="font-ui text-xs font-medium text-warm-900/40 uppercase tracking-wider">
            Próximas
          </p>
          <motion.div
            variants={stagger}
            initial="hidden"
            animate="show"
            transition={{ delayChildren: 0.35 }}
            className="space-y-2"
          >
            {upcoming.map((task) => (
              <motion.div key={task.id} variants={fadeUp} className="task-card">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-body text-sm text-warm-900 truncate">{task.title}</p>
                  {task.due_date && (
                    <span className="font-ui text-xs text-warm-900/40 shrink-0">
                      {isToday(parseISO(task.due_date))
                        ? "Hoje"
                        : format(parseISO(task.due_date), "dd MMM", { locale: ptBR })}
                    </span>
                  )}
                </div>
              </motion.div>
            ))}
          </motion.div>
        </section>
      )}

      {/* Empty state */}
      {!isLoading && tasks?.length === 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="py-12 text-center space-y-3"
        >
          <div className="animate-neural-pulse w-14 h-14 rounded-full bg-primary-700/10 mx-auto flex items-center justify-center">
            <span className="font-philosophical text-2xl text-primary-700/40">∅</span>
          </div>
          <p className="font-body text-sm text-warm-900/40">
            Nenhuma tarefa ainda. Comece pela aba Tarefas.
          </p>
        </motion.div>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
  color,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  color: string;
}) {
  return (
    <motion.div variants={fadeUp} className="bg-white rounded-2xl border border-parchment-200 p-4 space-y-3">
      <div className={`inline-flex p-2 rounded-xl ${color}`}>{icon}</div>
      <div>
        <p className="font-philosophical text-2xl text-warm-900 font-light">{value}</p>
        <p className="font-ui text-xs text-warm-900/50">{label}</p>
      </div>
    </motion.div>
  );
}
