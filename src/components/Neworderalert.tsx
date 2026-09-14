// components/Neworderalert.tsx

import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import {
  startAlertLoop,
  stopAlertLoop,
  unlockAudio,
} from "../utils/alertSounds";
import { t, inr } from "../theme";

/* =========================================================
   TYPES
========================================================= */

export interface AlertOrder {
  id: string;
  userName?: string;
  total: number;
  discount?: number;
  items: { name: string; quantity: number; portion?: string }[];
  customer?: { phone?: string; address?: string };
}

interface NewOrderAlertProps {
  /** Unaccepted, unmuted orders, newest first. */
  orders: AlertOrder[];
  onAccept: (orderId: string) => Promise<void> | void;
  /** Reason is what the guest will read on their screen. */
  onCancel: (orderId: string, reason: string) => Promise<void> | void;
  /** Silences the ring and hides the popup for this order only.
      The order stays Pending in the queue. */
  onMute: (orderId: string) => void;
  soundEnabled: boolean;
  onToggleSound: (enabled: boolean) => void;
  /** Fires the first time the browser lets audio through. */
  onAudioUnlocked?: () => void;
}

/* Quick picks — the kitchen shouldn't have to type the same
   sentence forty times a week. Free text is still there. */
export const CANCEL_REASONS = [
  "That dish isn't available right now",
  "Your address is outside our delivery area",
  "We couldn't reach you on the phone",
  "The kitchen is closed at the moment",
];

/* =========================================================
   ALERT
========================================================= */

export function NewOrderAlert({
  orders,
  onAccept,
  onCancel,
  onMute,
  soundEnabled,
  onToggleSound,
  onAudioUnlocked,
}: NewOrderAlertProps) {
  const [busy, setBusy] = useState<"accept" | "cancel" | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const current = orders[0];
  const queued = orders.length - 1;

  /* Browsers keep AudioContext suspended until the page has been
     interacted with. These listeners are deliberately NOT
     `{ once: true }` — the first click can land before the
     context exists, and a one-shot listener would never retry. */
  useEffect(() => {
    const handler = () => {
      if (unlockAudio()) onAudioUnlocked?.();
    };

    window.addEventListener("pointerdown", handler);
    window.addEventListener("keydown", handler);

    return () => {
      window.removeEventListener("pointerdown", handler);
      window.removeEventListener("keydown", handler);
    };
  }, [onAudioUnlocked]);

  /* Ring without a gap for as long as anything is waiting.
     The loop stops the moment the list empties — which is what
     accept, cancel and mute all do. */
  useEffect(() => {
    if (soundEnabled && orders.length > 0) {
      startAlertLoop();
    } else {
      stopAlertLoop();
    }

    return () => stopAlertLoop();
  }, [orders.length, soundEnabled]);

  /* A fresh order shouldn't inherit a half-typed cancel form */
  useEffect(() => {
    setCancelling(false);
  }, [current?.id]);

  /* Title bar counter, for when the tab is in the background */
  useEffect(() => {
    document.title =
      orders.length > 0
        ? `(${orders.length}) New order — Rao Place`
        : "Rao Place — Kitchen";

    return () => {
      document.title = "Rao Place — Kitchen";
    };
  }, [orders.length]);

  if (!current) return null;

  const handleAccept = async (): Promise<void> => {
    setBusy("accept");

    try {
      await onAccept(current.id);
    } finally {
      setBusy(null);
    }
  };

  const handleCancel = async (reason: string): Promise<void> => {
    setBusy("cancel");

    try {
      await onCancel(current.id, reason);
      setCancelling(false);
    } finally {
      setBusy(null);
    }
  };

  const shortId = current.id.slice(-6).toUpperCase();

  return (
    <div style={styles.backdrop} role="alertdialog" aria-live="assertive">
      <div style={styles.card}>
        <div style={styles.pulseRing}>
          <div style={styles.bell}>🔔</div>
        </div>

        <span style={styles.eyebrow}>NEW ORDER · #{shortId}</span>

        <h2 style={styles.title}>
          {current.userName || "A guest"} just ordered
        </h2>

        <div style={styles.items}>
          {current.items.slice(0, 6).map((item, index) => (
            <div key={index} style={styles.item}>
              <span style={styles.qty}>{item.quantity}×</span>

              <span style={{ flex: 1 }}>
                {item.name}
                {item.portion && (
                  <span style={styles.portion}> · {item.portion}</span>
                )}
              </span>
            </div>
          ))}

          {current.items.length > 6 && (
            <p style={styles.more}>
              and {current.items.length - 6} more
              {current.items.length - 6 === 1 ? " item" : " items"}
            </p>
          )}
        </div>

        <div style={styles.totalRow}>
          <span style={styles.totalLabel}>
            Order total
            {current.discount ? (
              <span style={styles.discountNote}>
                {" "}
                · {inr(current.discount)} discount applied
              </span>
            ) : null}
          </span>
          <strong style={styles.total}>{inr(current.total)}</strong>
        </div>

        {current.customer?.address && (
          <p style={styles.address}>
            {current.customer.address}
            {current.customer.phone && (
              <>
                {" · "}
                <a
                  href={`tel:${current.customer.phone}`}
                  style={styles.phoneLink}
                >
                  {current.customer.phone}
                </a>
              </>
            )}
          </p>
        )}

        {cancelling ? (
          <CancelReasonForm
            busy={busy === "cancel"}
            onSubmit={handleCancel}
            onBack={() => setCancelling(false)}
          />
        ) : (
          <>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => void handleAccept()}
              disabled={busy !== null}
              style={styles.acceptButton}
              autoFocus
            >
              {busy === "accept" ? "Accepting…" : "Accept order"}
            </button>

            <div style={styles.secondaryRow}>
              <button
                type="button"
                className="btn"
                onClick={() => onMute(current.id)}
                disabled={busy !== null}
                style={styles.muteButton}
              >
                🔕 Mute for now
              </button>

              <button
                type="button"
                className="btn"
                onClick={() => setCancelling(true)}
                disabled={busy !== null}
                style={styles.cancelButton}
              >
                Cancel order
              </button>
            </div>
          </>
        )}

        <div style={styles.footRow}>
          {queued > 0 ? (
            <span style={styles.queued}>
              {queued} more waiting behind this one
            </span>
          ) : (
            <span style={styles.queued}>
              Muted orders stay in the queue until you accept them
            </span>
          )}

          <button
            type="button"
            className="btn"
            onClick={() => onToggleSound(!soundEnabled)}
            style={styles.soundButton}
          >
            {soundEnabled ? "🔊 Sound on" : "🔇 Sound off"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   CANCEL REASON FORM
   Shared with the order queue in Admin, so cancelling from
   the popup and from the dropdown ask the same question.
========================================================= */

interface CancelReasonFormProps {
  busy: boolean;
  onSubmit: (reason: string) => void | Promise<void>;
  onBack: () => void;
}

export function CancelReasonForm({
  busy,
  onSubmit,
  onBack,
}: CancelReasonFormProps) {
  const [reason, setReason] = useState("");

  const trimmed = reason.trim();
  const canSend = trimmed.length >= 4 && !busy;

  return (
    <div style={styles.cancelBox}>
      <p style={styles.cancelHeading}>Why is this order being cancelled?</p>
      <p style={styles.cancelSub}>
        The guest sees this on their screen, so write it to them.
      </p>

      <div style={styles.reasonChips}>
        {CANCEL_REASONS.map((preset) => {
          const active = reason === preset;

          return (
            <button
              key={preset}
              type="button"
              className="btn"
              onClick={() => setReason(preset)}
              style={{
                ...styles.reasonChip,
                ...(active ? styles.reasonChipOn : {}),
              }}
            >
              {preset}
            </button>
          );
        })}
      </div>

      <textarea
        className="inp"
        rows={3}
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        placeholder="Or write your own message to the guest"
        style={styles.reasonInput}
        autoFocus
      />

      <div style={styles.cancelActions}>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={onBack}
          disabled={busy}
          style={styles.backButton}
        >
          Back
        </button>

        <button
          type="button"
          className="btn"
          onClick={() => void onSubmit(trimmed)}
          disabled={!canSend}
          style={{
            ...styles.confirmCancel,
            opacity: canSend ? 1 : 0.55,
          }}
        >
          {busy ? "Cancelling…" : "Cancel order and tell the guest"}
        </button>
      </div>
    </div>
  );
}

/* =========================================================
   STYLES
========================================================= */

const styles: Record<string, CSSProperties> = {
  backdrop: {
    position: "fixed",
    inset: 0,
    zIndex: 200,
    background: "rgba(18,36,30,.62)",
    backdropFilter: "blur(4px)",
    WebkitBackdropFilter: "blur(4px)",
    display: "grid",
    placeItems: "center",
    padding: 20,
    overflowY: "auto",
  },

  card: {
    width: "100%",
    maxWidth: 430,
    padding: "30px 30px 24px",
    background: t.surface,
    borderRadius: t.rLg,
    boxShadow: "0 30px 80px rgba(0,0,0,.4)",
    textAlign: "center",
    animation: "fadeUp .3s ease both",
  },

  pulseRing: {
    width: 68,
    height: 68,
    margin: "0 auto 18px",
    borderRadius: "50%",
    background: t.brassSoft,
    display: "grid",
    placeItems: "center",
    boxShadow: `0 0 0 0 ${t.brass}`,
    animation: "alertPulse 1.8s infinite",
  },

  bell: { fontSize: 30, lineHeight: 1 },

  eyebrow: {
    fontSize: 10,
    fontWeight: 800,
    letterSpacing: "0.26em",
    color: t.brass,
  },

  title: {
    margin: "10px 0 20px",
    fontFamily: t.display,
    fontWeight: 400,
    fontSize: 24,
    lineHeight: 1.25,
    color: t.ink,
  },

  items: {
    padding: "14px 16px",
    borderRadius: 12,
    background: t.surfaceAlt,
    border: `1px solid ${t.lineSoft}`,
    textAlign: "left",
  },

  item: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: "4px 0",
    fontSize: 13,
    color: t.text,
  },

  qty: {
    minWidth: 26,
    padding: "2px 6px",
    borderRadius: 5,
    background: t.surface,
    border: `1px solid ${t.line}`,
    fontSize: 10.5,
    fontWeight: 800,
    color: t.muted,
    textAlign: "center",
  },

  portion: { color: t.brass, fontWeight: 600 },

  more: { margin: "6px 0 0", fontSize: 11, color: t.faint },

  totalRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    marginTop: 16,
  },

  totalLabel: { fontSize: 12, color: t.muted, textAlign: "left" },

  discountNote: { color: t.green, fontWeight: 600 },

  total: { fontFamily: t.display, fontSize: 24, color: t.ink },

  address: {
    margin: "10px 0 0",
    fontSize: 11.5,
    lineHeight: 1.55,
    color: t.faint,
    textAlign: "left",
  },

  phoneLink: { color: t.brass, textDecoration: "none", fontWeight: 600 },

  acceptButton: {
    width: "100%",
    marginTop: 22,
    padding: 16,
    borderRadius: 12,
    background: t.ink,
    color: "#fff",
    fontSize: 14.5,
  },

  secondaryRow: { display: "flex", gap: 8, marginTop: 8 },

  muteButton: {
    flex: 1,
    padding: "11px 12px",
    borderRadius: 10,
    background: t.surface,
    border: `1px solid ${t.line}`,
    color: t.muted,
    fontSize: 12.5,
  },

  cancelButton: {
    flex: 1,
    padding: "11px 12px",
    borderRadius: 10,
    background: t.surface,
    border: "1px solid #EBD3D0",
    color: t.red,
    fontSize: 12.5,
  },

  /* ---------- Cancel form ---------- */

  cancelBox: {
    marginTop: 20,
    padding: "16px 16px 14px",
    borderRadius: 12,
    background: t.redSoft,
    border: "1px solid #EBD3D0",
    textAlign: "left",
  },

  cancelHeading: {
    margin: 0,
    fontSize: 13.5,
    fontWeight: 700,
    color: t.ink,
  },

  cancelSub: { margin: "4px 0 12px", fontSize: 11.5, color: t.muted },

  reasonChips: { display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 },

  reasonChip: {
    padding: "6px 10px",
    borderRadius: 8,
    background: t.surface,
    border: `1px solid ${t.line}`,
    color: t.muted,
    fontSize: 11.5,
    textAlign: "left",
  },

  reasonChipOn: { background: t.ink, borderColor: t.ink, color: "#fff" },

  reasonInput: {
    width: "100%",
    padding: "10px 12px",
    borderRadius: 10,
    border: `1px solid ${t.line}`,
    background: t.surface,
    fontSize: 13,
    lineHeight: 1.55,
    resize: "vertical",
    fontFamily: "inherit",
    color: t.text,
  },

  cancelActions: { display: "flex", gap: 8, marginTop: 10 },

  backButton: {
    padding: "10px 14px",
    borderRadius: 10,
    background: t.surface,
    border: `1px solid ${t.line}`,
    color: t.muted,
    fontSize: 12.5,
  },

  confirmCancel: {
    flex: 1,
    padding: "10px 14px",
    borderRadius: 10,
    background: t.red,
    color: "#fff",
    fontSize: 12.5,
  },

  footRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    marginTop: 14,
  },

  queued: { fontSize: 11, color: t.faint, textAlign: "left" },

  soundButton: {
    padding: "5px 10px",
    borderRadius: 8,
    background: t.surfaceAlt,
    border: `1px solid ${t.line}`,
    color: t.muted,
    fontSize: 11,
    flexShrink: 0,
  },
};