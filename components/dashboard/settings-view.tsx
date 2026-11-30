"use client";

import { useState, useEffect, useCallback, useTransition } from "react";
import { motion } from "framer-motion";
import { User, LogOut, Download } from "lucide-react";
import { useProfile } from "@/hooks/use-profile";
import { useQueryClient } from "@tanstack/react-query";
import { updateDisplayName, toggleCalendarSync, syncAllTasksToCalendar, checkCalendarStatus } from "@/actions/settings";
import { signOut } from "@/actions/auth";
import { useUser } from "@/hooks/use-user";
import { useTasks } from "@/hooks/use-tasks";
import { Calendar, CheckCircle, AlertCircle, RefreshCw } from "lucide-react";

function readLS(key: string, fallback: string) {
  if (typeof window === "undefined") return fallback;
  return localStorage.getItem(key) ?? fallback;
}

function writeLS(key: string, val: string) {
  if (typeof window !== "undefined") localStorage.setItem(key, val);
}

export function SettingsView() {
  const { data: profile, isLoading } = useProfile();
  const { user } = useUser();
  const { data: tasks = [] } = useTasks();
  const qc = useQueryClient();

  const [namePending,     startNameTransition]   = useTransition();
  const [calendarPending, startCalendarTransition] = useTransition();
  const [syncPending,     startSyncTransition]     = useTransition();
  const [nameValue,       setNameValue]      = useState("");
  const [isEditingName,   setIsEditingName]  = useState(false);
  const [calendarEnabled, setCalendarEnabled] = useState(false);
  const [calendarStatus,  setCalendarStatus]  = useState<Awaited<ReturnType<typeof checkCalendarStatus>> | null>(null);
  const [syncResult,      setSyncResult]     = useState<string | null>(null);

  // Preferências locais
  const [showQuotes,    setShowQuotes]    = useState(true);
  const [consistGoal,   setConsistGoal]   = useState(70);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    setShowQuotes(readLS("cozy_show_quotes", "true") === "true");
    setConsistGoal(parseInt(readLS("cozy_consistency_goal", "70")));
    setReducedMotion(readLS("cozy_reduced_motion", "false") === "true");
    // Carrega status do Google Calendar
    checkCalendarStatus().then(s => {
      setCalendarStatus(s);
      setCalendarEnabled(s.enabled ?? false);
    });
  }, []);

  function handleCalendarToggle() {
    const newVal = !calendarEnabled;
    setCalendarEnabled(newVal);
    setSyncResult(null);
    startCalendarTransition(async () => {
      await toggleCalendarSync(newVal);
      const s = await checkCalendarStatus();
      setCalendarStatus(s);
      if (newVal && s.hasToken) setSyncResult("sync_auto");
      else if (newVal && !s.hasToken) setSyncResult("no_token");
    });
  }

  function handleSyncNow() {
    setSyncResult(null);
    startSyncTransition(async () => {
      const r = await syncAllTasksToCalendar();
      if ("error" in r && r.error === "no_token") {
        setSyncResult("no_token");
      } else if ("synced" in r) {
        setSyncResult(r.synced === 0 ? "already_synced" : `synced_${r.synced}`);
      } else {
        setSyncResult("error");
      }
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

  function handleExportJSON() {
    const data = {
      exported_at: new Date().toISOString(),
      tasks: tasks.map(t => ({
        id: t.id,
        title: t.title,
        description: t.description,
        status: t.status,
        priority: t.priority,
        due_date: t.due_date,
        created_at: t.created_at,
      })),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href     = url;
    a.download = `cozy-tasks-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (isLoading) {
    return (
      <div className="max-w-lg mx-auto px-6 py-8 space-y-4">
        {[1,2,3].map(i => (
          <div key={i} className="h-14 animate-pulse" style={{ background: "rgba(104,120,134,0.08)", border: "1px solid var(--hairline-paper)" }} />
        ))}
      </div>
    );
  }

  const displayName = profile?.display_name ?? user?.user_metadata?.full_name ?? user?.email ?? "Usuário";
  const avatarUrl   = user?.user_metadata?.avatar_url as string | undefined;

  return (
    <div className="flex flex-col min-h-screen" style={{ background: "transparent" }}>

      {/* ── BANNER ARDÓSIA ────────────────────────────────────────────────── */}
      <div style={{ background: "var(--bg-slate-gradient)" }}>
        <div className="max-w-lg mx-auto px-6 pt-7 pb-7">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
            <p style={{
              fontFamily: "var(--font-mono)",
              fontSize: "9px",
              letterSpacing: "0.3em",
              textTransform: "uppercase",
              color: "rgba(242, 236, 225, 0.35)",
              marginBottom: "12px",
            }}>
              FIG. 04 — CONFIGURAÇÕES
            </p>

            <div className="flex items-center gap-4">
              {avatarUrl ? (
                <img src={avatarUrl} alt="" style={{ width: "48px", height: "48px", objectFit: "cover", border: "1px solid rgba(242,236,225,0.3)" }} />
              ) : (
                <div style={{
                  width: "48px",
                  height: "48px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: "rgba(242,236,225,0.1)",
                  border: "1px solid rgba(242,236,225,0.22)",
                }}>
                  <User size={20} color="rgba(242,236,225,0.6)" />
                </div>
              )}

              <div>
                <p style={{
                  fontFamily: "var(--font-display)",
                  fontWeight: 300,
                  fontSize: "1.6rem",
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                  color: "#F2ECE1",
                  lineHeight: 1,
                }}>
                  {displayName}
                </p>
                <p style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "10px",
                  letterSpacing: "0.1em",
                  color: "rgba(242, 236, 225, 0.4)",
                  marginTop: "4px",
                }}>
                  {user?.email}
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* ── SEÇÕES ────────────────────────────────────────────────────────── */}
      <div className="flex-1 max-w-lg mx-auto w-full px-6 py-7 space-y-7 animate-appear delay-1">

        {/* 1. Identidade */}
        <SettingSection label="Identidade">
          <SettingRow label="Nome de exibição">
            {isEditingName ? (
              <div className="flex items-center gap-2 mt-2">
                <input
                  autoFocus
                  value={nameValue}
                  onChange={e => setNameValue(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === "Enter") handleSaveName();
                    if (e.key === "Escape") setIsEditingName(false);
                  }}
                  placeholder={displayName}
                  style={{
                    flex: 1,
                    fontFamily: "var(--font-body)",
                    fontSize: "13px",
                    color: "var(--ink)",
                    background: "transparent",
                    border: "none",
                    borderBottom: "1px solid var(--ink)",
                    outline: "none",
                    padding: "2px 0",
                  }}
                />
                <button
                  onClick={handleSaveName}
                  disabled={namePending || !nameValue.trim()}
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "9px",
                    letterSpacing: "0.14em",
                    textTransform: "uppercase",
                    color: "var(--ink)",
                    background: "none",
                    border: "1px solid var(--hairline-paper)",
                    cursor: "pointer",
                    padding: "4px 10px",
                    opacity: namePending ? 0.5 : 1,
                  }}
                >
                  {namePending ? "..." : "Salvar"}
                </button>
                <button
                  onClick={() => setIsEditingName(false)}
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "9px",
                    letterSpacing: "0.14em",
                    textTransform: "uppercase",
                    color: "var(--ink-3)",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    padding: "4px 0",
                  }}
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => { setNameValue(displayName); setIsEditingName(true); }}
                className="transition-opacity hover:opacity-60"
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "9px",
                  letterSpacing: "0.14em",
                  textTransform: "uppercase",
                  color: "var(--ink-3)",
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  padding: 0,
                  borderBottom: "1px solid var(--hairline-paper)",
                  paddingBottom: "1px",
                }}
              >
                Editar →
              </button>
            )}
          </SettingRow>
        </SettingSection>

        {/* 2. Citações */}
        <SettingSection label="Citações">
          <SettingRow label="Exibir citação diária no Início">
            <Toggle
              value={showQuotes}
              onChange={v => { setShowQuotes(v); writeLS("cozy_show_quotes", String(v)); }}
            />
          </SettingRow>
        </SettingSection>

        {/* 3. Meta de Consistência */}
        <SettingSection label="Meta de Consistência">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p style={{
                fontFamily: "var(--font-body)",
                fontSize: "13px",
                color: "var(--ink-2)",
              }}>
                Meta diária de conclusão
              </p>
              <span style={{
                fontFamily: "var(--font-display)",
                fontWeight: 300,
                fontSize: "1.4rem",
                letterSpacing: "0.04em",
                color: "var(--ink)",
              }}>
                {consistGoal}%
              </span>
            </div>
            <input
              type="range"
              min={50}
              max={100}
              step={5}
              value={consistGoal}
              onChange={e => {
                const v = parseInt(e.target.value);
                setConsistGoal(v);
                writeLS("cozy_consistency_goal", String(v));
              }}
              className="w-full"
              style={{ accentColor: "var(--accent)" }}
            />
            <div className="flex justify-between">
              {[50, 60, 70, 80, 90, 100].map(v => (
                <span key={v} style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "8px",
                  letterSpacing: "0.08em",
                  color: v === consistGoal ? "var(--ink)" : "var(--ink-3)",
                }}>
                  {v}%
                </span>
              ))}
            </div>
            <p style={{
              fontFamily: "var(--font-mono)",
              fontSize: "9px",
              letterSpacing: "0.1em",
              color: "var(--ink-3)",
            }}>
              Usado para calcular sequências e anéis no calendário.
            </p>
          </div>
        </SettingSection>

        {/* 4. Movimento */}
        <SettingSection label="Movimento">
          <SettingRow label="Reduzir animações (NeuralAstrolabe estático)">
            <Toggle
              value={reducedMotion}
              onChange={v => { setReducedMotion(v); writeLS("cozy_reduced_motion", String(v)); }}
            />
          </SettingRow>
        </SettingSection>

        {/* 5. Google Calendar */}
        <SettingSection label="Google Calendar">
          <div className="space-y-3">
            <SettingRow label="Sincronizar tarefas com Google Calendar">
              <Toggle
                value={calendarEnabled}
                onChange={handleCalendarToggle}
                disabled={calendarPending}
              />
            </SettingRow>

            {/* Status da conexão */}
            {calendarStatus && (
              <div className="flex items-center gap-2">
                {calendarStatus.hasToken ? (
                  <CheckCircle size={12} style={{ color: "#5C7A5C" }} />
                ) : (
                  <AlertCircle size={12} style={{ color: "#B45309" }} />
                )}
                <span style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "9px",
                  letterSpacing: "0.1em",
                  color: calendarStatus.hasToken ? "#5C7A5C" : "#B45309",
                }}>
                  {calendarStatus.hasToken
                    ? "Conectado ao Google"
                    : "Token expirado — faça login novamente"}
                </span>
              </div>
            )}

            {/* Resultado da sincronização */}
            {syncResult && (
              <p style={{
                fontFamily: "var(--font-mono)",
                fontSize: "9px",
                letterSpacing: "0.1em",
                color: syncResult === "no_token" ? "#B45309" : "var(--ink-3)",
              }}>
                {syncResult === "no_token" && "Faça login novamente para sincronizar."}
                {syncResult === "already_synced" && "Todas as tarefas já estão sincronizadas."}
                {syncResult === "sync_auto" && "Tarefas sincronizadas automaticamente."}
                {syncResult === "error" && "Erro ao sincronizar. Tente novamente."}
                {syncResult.startsWith("synced_") && `${syncResult.replace("synced_", "")} tarefa(s) sincronizadas com Google Calendar.`}
              </p>
            )}

            {/* Botão sincronizar agora */}
            {calendarEnabled && (
              <button
                onClick={handleSyncNow}
                disabled={syncPending || !calendarStatus?.hasToken}
                className="flex items-center gap-1.5 transition-opacity hover:opacity-70 disabled:opacity-40"
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "9px",
                  letterSpacing: "0.14em",
                  textTransform: "uppercase",
                  color: "var(--ink)",
                  background: "none",
                  border: "1px solid var(--hairline-paper)",
                  cursor: "pointer",
                  padding: "5px 10px",
                }}
              >
                <RefreshCw size={10} style={{ animation: syncPending ? "spin 1s linear infinite" : "none" }} />
                {syncPending ? "Sincronizando..." : "Sincronizar agora"}
              </button>
            )}

            {!calendarStatus?.hasClientCreds && (
              <p style={{
                fontFamily: "var(--font-mono)",
                fontSize: "8px",
                letterSpacing: "0.08em",
                color: "#B45309",
                lineHeight: 1.5,
              }}>
                ⚠ GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET precisam estar configurados na Vercel.
              </p>
            )}
          </div>
        </SettingSection>

        {/* 6. Dados */}
        <SettingSection label="Dados">
          <SettingRow label={`Exportar ${tasks.length} tarefas como JSON`}>
            <button
              onClick={handleExportJSON}
              className="flex items-center gap-1.5 transition-opacity hover:opacity-70"
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: "9px",
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                color: "var(--ink)",
                background: "none",
                border: "1px solid var(--hairline-paper)",
                cursor: "pointer",
                padding: "5px 10px",
              }}
            >
              <Download size={11} /> Baixar
            </button>
          </SettingRow>

          <div style={{ borderTop: "1px solid var(--hairline-paper)", marginTop: "12px", paddingTop: "12px" }}>
            <form action={signOut}>
              <button
                type="submit"
                className="flex items-center gap-2 transition-opacity hover:opacity-70"
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "10px",
                  letterSpacing: "0.18em",
                  textTransform: "uppercase",
                  color: "#9B3A3A",
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  padding: 0,
                }}
              >
                <LogOut size={13} />
                Sair da conta
              </button>
            </form>
          </div>
        </SettingSection>

        {/* Rodapé */}
        <div className="text-center pt-4">
          <p style={{
            fontFamily: "var(--font-script)",
            fontSize: "1rem",
            color: "var(--ink-3)",
          }}>
            &ldquo;Conhece-te a ti mesmo — e configura teu app de acordo.&rdquo;
          </p>
          <p style={{
            fontFamily: "var(--font-mono)",
            fontSize: "8px",
            letterSpacing: "0.22em",
            textTransform: "uppercase",
            color: "var(--ink-3)",
            marginTop: "8px",
            opacity: 0.5,
          }}>
            Cozy Tasks · Arquivo Científico v4
          </p>
        </div>
      </div>
    </div>
  );
}

function SettingSection({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <div className="flex items-center gap-3" style={{ borderBottom: "1px solid var(--hairline-paper)", paddingBottom: "6px" }}>
        <span style={{
          fontFamily: "var(--font-mono)",
          fontSize: "9px",
          letterSpacing: "0.26em",
          textTransform: "uppercase",
          color: "var(--ink-3)",
        }}>
          {label}
        </span>
      </div>
      {children}
    </section>
  );
}

function SettingRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <p style={{
        fontFamily: "var(--font-body)",
        fontSize: "13px",
        color: "var(--ink-2)",
        flex: 1,
      }}>
        {label}
      </p>
      {children}
    </div>
  );
}

function Toggle({ value, onChange, disabled }: { value: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button
      role="switch"
      aria-checked={value}
      onClick={() => !disabled && onChange(!value)}
      disabled={disabled}
      style={{
        width: "36px",
        height: "20px",
        background: value ? "var(--accent)" : "rgba(104,120,134,0.2)",
        border: "1px solid var(--hairline-paper)",
        cursor: disabled ? "not-allowed" : "pointer",
        position: "relative",
        flexShrink: 0,
        transition: "background 0.15s",
        opacity: disabled ? 0.5 : 1,
      }}
    >
      <span style={{
        position: "absolute",
        top: "2px",
        left: value ? "17px" : "2px",
        width: "14px",
        height: "14px",
        background: value ? "#F2ECE1" : "rgba(104,120,134,0.6)",
        transition: "left 0.15s",
      }} />
    </button>
  );
}
