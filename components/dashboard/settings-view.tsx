"use client";

import { useState, useTransition } from "react";
import { Calendar, User, LogOut, ChevronRight } from "lucide-react";
import { clsx } from "clsx";
import { useProfile } from "@/hooks/use-profile";
import { useQueryClient } from "@tanstack/react-query";
import { toggleCalendarSync, updateDisplayName } from "@/actions/settings";
import { signOut } from "@/actions/auth";
import { useUser } from "@/hooks/use-user";

export function SettingsView() {
  const { data: profile, isLoading } = useProfile();
  const { user } = useUser();
  const qc = useQueryClient();

  const [calendarPending, startCalendarTransition] = useTransition();
  const [namePending, startNameTransition] = useTransition();
  const [nameValue, setNameValue] = useState("");
  const [isEditingName, setIsEditingName] = useState(false);

  function handleCalendarToggle() {
    if (!profile) return;
    const newValue = !profile.google_calendar_enabled;
    startCalendarTransition(async () => {
      await toggleCalendarSync(newValue);
      qc.invalidateQueries({ queryKey: ["profile"] });
    });
  }

  function handleSaveName() {
    if (!nameValue.trim()) return;
    startNameTransition(async () => {
      await updateDisplayName(nameValue.trim());
      qc.invalidateQueries({ queryKey: ["profile"] });
      setIsEditingName(false);
    });
  }

  if (isLoading) {
    return (
      <div className="max-w-lg mx-auto px-4 py-6 space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-16 rounded-2xl bg-parchment-200 animate-pulse" />
        ))}
      </div>
    );
  }

  const displayName =
    profile?.display_name ?? user?.user_metadata?.full_name ?? user?.email ?? "Usuário";
  const avatarUrl = user?.user_metadata?.avatar_url;

  return (
    <div className="max-w-lg mx-auto px-4 py-6 space-y-6">
      {/* Page title (desktop) */}
      <h1 className="hidden md:block font-philosophical text-3xl text-primary-700 font-light">
        Configurações
      </h1>

      {/* Profile section */}
      <section className="space-y-3">
        <p className="font-ui text-xs font-medium text-warm-900/40 uppercase tracking-wider px-1">
          Perfil
        </p>

        <div className="bg-white rounded-2xl border border-parchment-200 overflow-hidden">
          {/* Avatar + name */}
          <div className="flex items-center gap-4 p-5 border-b border-parchment-100">
            {avatarUrl ? (
              <img src={avatarUrl} alt="" className="w-12 h-12 rounded-full object-cover shrink-0" />
            ) : (
              <div className="w-12 h-12 rounded-full bg-secondary-300 flex items-center justify-center shrink-0">
                <User size={20} className="text-primary-700" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="font-body text-sm font-medium text-warm-900 truncate">{displayName}</p>
              <p className="font-body text-xs text-warm-900/50 truncate">{user?.email}</p>
            </div>
          </div>

          {/* Edit display name */}
          <div className="p-4">
            {isEditingName ? (
              <div className="flex items-center gap-2">
                <input
                  autoFocus
                  value={nameValue}
                  onChange={(e) => setNameValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSaveName();
                    if (e.key === "Escape") setIsEditingName(false);
                  }}
                  placeholder={displayName}
                  className="flex-1 px-3 py-2 rounded-xl bg-parchment-100 font-body text-sm text-warm-900 outline-none border border-transparent focus:border-primary-700/30 transition-colors"
                />
                <button
                  onClick={handleSaveName}
                  disabled={namePending || !nameValue.trim()}
                  className="px-4 py-2 bg-primary-700 text-white font-ui text-sm rounded-xl hover:bg-primary-700/90 disabled:opacity-50 transition-colors"
                >
                  {namePending ? "..." : "Salvar"}
                </button>
                <button
                  onClick={() => setIsEditingName(false)}
                  className="px-3 py-2 bg-parchment-100 text-warm-900/60 font-ui text-sm rounded-xl hover:bg-parchment-200 transition-colors"
                >
                  Cancelar
                </button>
              </div>
            ) : (
              <button
                onClick={() => { setNameValue(displayName); setIsEditingName(true); }}
                className="flex items-center justify-between w-full font-ui text-sm text-warm-900/50 hover:text-primary-700 transition-colors"
              >
                <span>Editar nome de exibição</span>
                <ChevronRight size={16} />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Integrations section */}
      <section className="space-y-3">
        <p className="font-ui text-xs font-medium text-warm-900/40 uppercase tracking-wider px-1">
          Integrações
        </p>

        <div className="bg-white rounded-2xl border border-parchment-200 p-4">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-secondary-300/30 flex items-center justify-center shrink-0">
              <Calendar size={20} className="text-primary-700" />
            </div>

            <div className="flex-1 min-w-0">
              <p className="font-ui text-sm font-medium text-warm-900">Google Calendar</p>
              <p className="font-body text-xs text-warm-900/50 mt-0.5 leading-relaxed">
                Tarefas com data limite são adicionadas automaticamente ao seu calendário.
                {!profile?.google_calendar_enabled && (
                  <span className="block mt-1 text-warning">
                    Necessário ter feito login com permissão ao Google Calendar.
                  </span>
                )}
              </p>
            </div>

            {/* Toggle */}
            <button
              onClick={handleCalendarToggle}
              disabled={calendarPending}
              role="switch"
              aria-checked={profile?.google_calendar_enabled ?? false}
              className={clsx(
                "relative w-11 h-6 rounded-full transition-colors shrink-0 mt-0.5 disabled:opacity-60",
                profile?.google_calendar_enabled ? "bg-primary-700" : "bg-parchment-200"
              )}
            >
              <span
                className={clsx(
                  "absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-transform",
                  profile?.google_calendar_enabled ? "translate-x-6" : "translate-x-1"
                )}
              />
            </button>
          </div>
        </div>
      </section>

      {/* Danger zone */}
      <section className="space-y-3">
        <p className="font-ui text-xs font-medium text-warm-900/40 uppercase tracking-wider px-1">
          Conta
        </p>
        <div className="bg-white rounded-2xl border border-parchment-200 overflow-hidden">
          <form action={signOut}>
            <button
              type="submit"
              className="w-full flex items-center gap-3 px-5 py-4 font-ui text-sm text-danger hover:bg-danger/5 transition-colors"
            >
              <LogOut size={16} />
              Sair da conta
            </button>
          </form>
        </div>
      </section>

      {/* Philosophical footer */}
      <blockquote className="quote-block text-center mx-auto max-w-xs">
        <p className="font-philosophical text-sm text-primary-700/60 italic">
          &ldquo;Conhece-te a ti mesmo — e configura teu app de acordo.&rdquo;
        </p>
      </blockquote>
    </div>
  );
}
