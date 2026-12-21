"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { savePushSubscription, deletePushSubscription } from "@/actions/push";
import { SettingRow, Toggle } from "@/components/dashboard/settings-view";

const IOS_HINT =
  "Para receber avisos no iPhone, instale o app na tela de início (Compartilhar → Adicionar à Tela de Início). Requer iOS 16.4 ou mais novo.";
const DENIED =
  "As notificações estão bloqueadas. Libere nas configurações do navegador para este site.";

const hintStyle = {
  fontFamily: "var(--font-mono)",
  fontSize: "9px",
  letterSpacing: "0.1em",
  lineHeight: 1.5,
  color: "#B45309",
} as const;

const noopSubscribe = () => () => {};
const isPushSupported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

export function PushToggle() {
  // null on the server, so the first client render matches the HTML.
  const supported = useSyncExternalStore(noopSubscribe, isPushSupported, () => null);
  const [enabled, setEnabled] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!supported) return;
    navigator.serviceWorker.ready
      .then((reg) => {
        if (Notification.permission === "denied") setMessage(DENIED);
        return reg.pushManager.getSubscription();
      })
      .then((sub) => setEnabled(!!sub))
      .catch(() => {});
  }, [supported]);

  async function turnOn() {
    if ((await Notification.requestPermission()) !== "granted") return setMessage(DENIED);
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
    });
    const res = await savePushSubscription(sub.toJSON());
    if ("error" in res) {
      await sub.unsubscribe();
      return setMessage(res.error);
    }
    setEnabled(true);
  }

  async function turnOff() {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (sub) {
      const res = await deletePushSubscription(sub.endpoint);
      if ("error" in res) return setMessage(res.error);
      await sub.unsubscribe();
    }
    setEnabled(false);
  }

  async function handleToggle(on: boolean) {
    setPending(true);
    setMessage(null);
    try {
      await (on ? turnOn() : turnOff());
    } catch {
      setMessage("Não foi possível alterar as notificações. Tente novamente.");
    } finally {
      setPending(false);
    }
  }

  if (supported === false) return <p style={hintStyle}>{IOS_HINT}</p>;

  return (
    <div className="space-y-3">
      <SettingRow label="Notificações de estoque">
        <Toggle value={enabled} onChange={handleToggle} disabled={pending || supported === null} />
      </SettingRow>
      {message && <p style={hintStyle}>{message}</p>}
    </div>
  );
}
