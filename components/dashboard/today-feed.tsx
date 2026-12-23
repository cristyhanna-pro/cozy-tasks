"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { differenceInCalendarDays, format, formatDistanceToNowStrict, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Star } from "lucide-react";
import { PhotoDialog } from "@/components/mural/photo-dialog";
import { pinHeight } from "@/lib/home";
import type { FeedPhoto } from "@/actions/mural";
import type { Task } from "@/types/database.types";
import { useColumnCount } from "@/hooks/use-column-count";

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

export function overdueLabel(due: string, today: string): string | null {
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
  // Add-tile state: kept here so the tile stays a plain view of it.
  const [tile, setTile] = useState<TileState>(CLOSED_TILE);
  const inputRef = useRef<HTMLInputElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const n = useColumnCount(gridRef);
  const columns: Task[][] = Array.from({ length: n }, () => []);
  feed.forEach((t, i) => columns[i % n].push(t));

  const pin = (task: Task) => {
    const photo = photos[task.id];
    const revealed = task.status === "done" || completingIds.has(task.id);
    const late = task.status !== "done" && task.due_date ? overdueLabel(task.due_date, today) : null;
    const body = (
      <>
        <div
          className="relative overflow-hidden"
          style={{
            // Phone (2 columns) keeps fixed heights; wider columns keep the same portrait shape instead.
            ...(n > 2 ? { aspectRatio: `180 / ${pinHeight(task.id, task.title)}` } : { height: pinHeight(task.id, task.title) }),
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
      <div ref={gridRef} className="flex gap-2.5">
        {columns.map((col, c) => (
          <div key={c} className="min-w-0 flex-1">
            {col.map(pin)}
            {/* Always last in the last column: a fixed parent, so adding a task never remounts it (focus stays). */}
            {c === n - 1 && <AddTile key="add-tile" tile={tile} setTile={setTile} inputRef={inputRef} onCapture={onCapture} />}
          </div>
        ))}
      </div>
      {viewing && (
        <PhotoDialog url={viewing.url} alt={viewing.alt} color={viewing.color} credit={viewing} onClose={() => setViewing(null)} />
      )}
    </section>
  );
}

type TileState = { open: boolean; text: string; priority: "low" | "high"; saving: boolean; failed: boolean };
const CLOSED_TILE: TileState = { open: false, text: "", priority: "low", saving: false, failed: false };

type TileProps = {
  tile: TileState;
  setTile: React.Dispatch<React.SetStateAction<TileState>>;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onCapture: MasonryProps["onCapture"];
};

function AddTile({ tile, setTile, inputRef, onCapture }: TileProps) {
  const update = (patch: Partial<TileState>) => setTile(t => ({ ...t, ...patch }));

  async function submit() {
    const title = tile.text.trim();
    if (!title || tile.saving) return;
    update({ saving: true, failed: false });
    try {
      await onCapture(title, tile.priority);
      update({ text: "", priority: "low", saving: false });
      inputRef.current?.focus();
    } catch {
      update({ saving: false, failed: true }); // keep the typed text
    }
  }

  const box: React.CSSProperties = {
    minHeight: "110px",
    borderRadius: "16px",
    border: "2px dashed var(--blue)",
    color: "var(--blue)",
  };

  if (!tile.open) {
    return (
      <button type="button" onClick={() => {
          // Focus inside the tap (iOS opens the keyboard only then), never on a column-change remount.
          flushSync(() => update({ open: true }));
          inputRef.current?.focus();
        }} className="font-ui flex w-full items-center justify-center text-xs font-semibold" style={box}>
        + tarefa de hoje
      </button>
    );
  }
  return (
    <div className="flex flex-col justify-center gap-2 p-3" style={box}>
      <input
        ref={inputRef}
        readOnly={tile.saving}
        value={tile.text}
        onChange={e => update({ text: e.target.value })}
        onKeyDown={e => {
          if (e.key === "Enter") submit();
          if (e.key === "Escape" && !tile.text) setTile(CLOSED_TILE);
        }}
        placeholder="Nova tarefa..."
        aria-label="Nova tarefa de hoje"
        className="font-ui w-full bg-transparent text-sm outline-none"
        style={{ color: "var(--ink)" }}
      />
      {tile.failed && (
        <p role="alert" className="font-ui text-xs" style={{ color: "var(--late)" }}>
          Não consegui salvar. Tente de novo.
        </p>
      )}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => update({ priority: tile.priority === "low" ? "high" : "low" })}
          aria-label="Prioridade alta"
          title={tile.priority === "high" ? "Alta prioridade" : "Prioridade normal"}
          className="p-1"
        >
          <Star size={16} fill={tile.priority === "high" ? "var(--gold)" : "none"} style={{ color: "var(--blue)" }} />
        </button>
        {tile.text.trim() && (
          <button type="button" onClick={submit} disabled={tile.saving} className="font-ui text-xs font-semibold disabled:opacity-50">
            {tile.saving ? "Salvando…" : "Adicionar ↵"}
          </button>
        )}
      </div>
    </div>
  );
}
