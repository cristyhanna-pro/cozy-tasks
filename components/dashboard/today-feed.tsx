"use client";

import { useState } from "react";
import { differenceInCalendarDays, format, formatDistanceToNowStrict, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Star } from "lucide-react";
import { PhotoDialog } from "@/components/mural/photo-dialog";
import { pinHeight } from "@/lib/home";
import type { FeedPhoto } from "@/actions/mural";
import type { Task } from "@/types/database.types";

export function FeedHeader({ feed, loading, reducedMotion }: { feed: Task[]; loading: boolean; reducedMotion: boolean }) {
  const total = feed.length;
  const done = feed.filter(t => t.status === "done").length;
  return (
    <header>
      <p className="font-ui text-xs" style={{ color: "var(--ink-3)" }}>
        {format(new Date(), "EEEE, d 'de' MMMM", { locale: ptBR })}
      </p>
      <h1 style={{
        fontFamily: "var(--font-display)",
        fontWeight: 800,
        fontSize: "clamp(2.2rem, 7vw, 3.2rem)",
        textTransform: "uppercase",
        letterSpacing: "0.03em",
        lineHeight: 1,
        color: "var(--blue-deep)",
      }}>
        Seu mural de hoje
      </h1>
      {!loading && (
        <p className="font-ui mt-1 text-sm" style={{ color: "var(--ink)" }}>
          {done} de {total} reveladas · faltam <b>{total - done}</b>
        </p>
      )}
      <div className="mt-2 overflow-hidden" style={{ height: "5px", borderRadius: "3px", background: "var(--divider)" }}>
        <div style={{
          height: "100%",
          width: total ? `${(done / total) * 100}%` : "0%",
          background: "var(--gold)",
          borderRadius: "3px",
          transition: reducedMotion ? "none" : "width 0.6s ease",
        }} />
      </div>
    </header>
  );
}

function overdueLabel(due: string, today: string): string | null {
  const days = differenceInCalendarDays(parseISO(today), parseISO(due.slice(0, 10)));
  if (days < 1) return null;
  // floor: from midnight of the due day, any part of today still counts as whole days.
  return days === 1 ? "ontem" : formatDistanceToNowStrict(parseISO(due.slice(0, 10)), { locale: ptBR, roundingMethod: "floor" });
}

type MasonryProps = {
  feed: Task[];
  today: string;
  photos: Record<string, FeedPhoto>;
  completingIds: Set<string>;
  reducedMotion: boolean;
  onToggle: (task: Task) => void;
  onCapture: (title: string, priority: "low" | "high") => Promise<void>;
};

export function FeedMasonry({ feed, today, photos, completingIds, reducedMotion, onToggle, onCapture }: MasonryProps) {
  const [viewing, setViewing] = useState<FeedPhoto | null>(null);
  const columns: Task[][] = [[], []];
  const heights = [0, 0];
  feed.forEach((t, i) => {
    columns[i % 2].push(t);
    heights[i % 2] += pinHeight(i, t.title);
  });
  const tileColumn = heights[1] < heights[0] ? 1 : 0;

  const pin = (task: Task) => {
    const i = feed.indexOf(task);
    const photo = photos[task.id];
    const revealed = task.status === "done" || completingIds.has(task.id);
    const late = task.status !== "done" && task.due_date ? overdueLabel(task.due_date, today) : null;
    const body = (
      <>
        <div
          className="relative overflow-hidden"
          style={{
            height: pinHeight(i, task.title),
            borderRadius: "16px",
            boxShadow: "var(--shadow-float)",
            background: photo?.color ?? "var(--blue-baby)",
          }}
        >
          {photo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={photo.thumb}
              alt=""
              loading="lazy"
              className="block h-full w-full object-cover"
              style={{
                filter: revealed ? "none" : "blur(9px) brightness(.85)",
                transform: revealed ? "none" : "scale(1.2)",
                transition: reducedMotion ? "none" : "filter 0.6s ease, transform 0.6s ease",
              }}
            />
          )}
          {revealed ? (
            <span
              aria-hidden
              className="absolute flex items-center justify-center rounded-full text-xs"
              style={{ top: 8, right: 8, width: 22, height: 22, background: "var(--gold)", color: "var(--blue-deep)" }}
            >
              ✓
            </span>
          ) : (
            <span aria-hidden className="absolute inset-0 flex items-center justify-center text-[22px]">🔒</span>
          )}
        </div>
        <span
          className="mx-0.5 mt-1.5 block font-ui"
          style={{
            fontSize: "12px",
            fontWeight: 600,
            color: "var(--ink)",
            textDecoration: task.status === "done" ? "line-through" : undefined,
            opacity: task.status === "done" ? 0.6 : 1,
          }}
        >
          {task.title}
        </span>
        {late && (
          <span className="mx-0.5 block font-ui" style={{ fontSize: "10px", color: "var(--late)" }}>
            atrasada · {late}
          </span>
        )}
      </>
    );

    if (task.status !== "done") {
      return (
        <button key={task.id} type="button" aria-label={`Concluir ${task.title}`} onClick={() => onToggle(task)} className="mb-3 block w-full text-left">
          {body}
        </button>
      );
    }
    // Pool exhausted: nothing to enlarge.
    if (!photo) return <div key={task.id} className="mb-3">{body}</div>;
    return (
      <button key={task.id} type="button" aria-label={`Ver foto de ${task.title}`} onClick={() => setViewing(photo)} className="mb-3 block w-full text-left">
        {body}
      </button>
    );
  };

  return (
    <section aria-label="Feed de hoje">
      {feed.length === 0 && (
        <p className="font-ui pb-3 text-center text-sm" style={{ color: "var(--ink-3)" }}>
          Seu mural de hoje está vazio
        </p>
      )}
      <div className="flex gap-2.5">
        {columns.map((col, c) => (
          <div key={c} className="min-w-0 flex-1">
            {col.map(pin)}
            {c === tileColumn && <AddTile onCapture={onCapture} />}
          </div>
        ))}
      </div>
      {viewing && <PhotoDialog {...viewing} onClose={() => setViewing(null)} />}
    </section>
  );
}

function AddTile({ onCapture }: { onCapture: MasonryProps["onCapture"] }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [priority, setPriority] = useState<"low" | "high">("low");

  async function submit() {
    const title = text.trim();
    if (!title) return;
    await onCapture(title, priority);
    setText("");
    setPriority("low");
  }

  const box: React.CSSProperties = {
    minHeight: "110px",
    borderRadius: "16px",
    border: "2px dashed var(--blue)",
    color: "var(--blue)",
  };

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="font-ui flex w-full items-center justify-center text-xs font-semibold" style={box}>
        + tarefa de hoje
      </button>
    );
  }
  return (
    <div className="flex flex-col justify-center gap-2 p-3" style={box}>
      <input
        autoFocus
        value={text}
        onChange={e => setText(e.target.value)}
        onKeyDown={e => {
          if (e.key === "Enter") submit();
          if (e.key === "Escape" && !text) setOpen(false);
        }}
        placeholder="Nova tarefa..."
        aria-label="Nova tarefa de hoje"
        className="font-ui w-full bg-transparent text-sm outline-none"
        style={{ color: "var(--ink)" }}
      />
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setPriority(p => (p === "low" ? "high" : "low"))}
          aria-label="Prioridade alta"
          title={priority === "high" ? "Alta prioridade" : "Prioridade normal"}
          className="p-1"
        >
          <Star size={16} fill={priority === "high" ? "var(--gold)" : "none"} style={{ color: "var(--blue)" }} />
        </button>
        {text.trim() && (
          <button type="button" onClick={submit} className="font-ui text-xs font-semibold">
            Adicionar ↵
          </button>
        )}
      </div>
    </div>
  );
}
