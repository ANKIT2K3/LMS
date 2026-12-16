import { useCallback, useEffect, useId, useRef, useState } from "react";
import axios from "axios";
import { CalendarCheck, Camera, CheckCircle2, Clock, QrCode, ScanLine, ShieldCheck } from "lucide-react";
import type { Html5Qrcode } from "html5-qrcode";
import { useAuth } from "@/features/auth/AuthContext";
import { Spinner } from "@/components/ui";
import {
  attendanceError,
  fetchAttendanceHistory,
  scanAttendance,
  type LearnerHistory,
  type ScanResult,
} from "@/services/attendanceService";
import "./scan-attendance.css";

type CameraState = "stopped" | "starting" | "running" | "stopping";

const dateTime = (iso: string) =>
  new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));

// ── Camera scanner ───────────────────────────────────────────────────────────

function CameraScanner({ onToken, disabled }: { onToken: (token: string) => void; disabled: boolean }) {
  const [camera, setCamera] = useState<CameraState>("stopped");
  const readerId = "qr-reader-" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const scanner = useRef<Html5Qrcode | null>(null);
  const cameraRef = useRef(camera);
  const cancelled = useRef(false);
  const decoded = useRef(false);
  const mounted = useRef(true);
  const stopTask = useRef<Promise<void> | null>(null);

  function update(next: CameraState) {
    cameraRef.current = next;
    if (mounted.current) setCamera(next);
  }

  async function stopCamera() {
    cancelled.current = true;
    if (cameraRef.current === "starting" || cameraRef.current === "stopped") return;
    if (stopTask.current) return stopTask.current;
    update("stopping");
    stopTask.current = (async () => {
      try {
        if (scanner.current?.isScanning) await scanner.current.stop();
      } catch {
        /* Camera may already have been interrupted. */
      }
      try {
        scanner.current?.clear();
      } catch {
        /* A subsequent start gets a new reader. */
      }
      update("stopped");
      stopTask.current = null;
    })();
    return stopTask.current;
  }

  useEffect(() => {
    mounted.current = true;
    const hide = () => {
      if (document.hidden) void stopCamera();
    };
    const leave = () => void stopCamera();
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", leave);
    return () => {
      mounted.current = false;
      cancelled.current = true;
      void stopCamera();
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", leave);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function startCamera() {
    if (cameraRef.current !== "stopped" || disabled) return;
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      throw new Error(
        "Camera scanning needs HTTPS or localhost. Use the attendance token option below.",
      );
    }
    cancelled.current = false;
    decoded.current = false;
    update("starting");
    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      if (cancelled.current || !mounted.current) {
        update("stopped");
        return;
      }
      const instance = new Html5Qrcode(readerId, { verbose: false });
      scanner.current = instance;
      await instance.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: (width: number, height: number) => ({
            width: Math.round(Math.min(width, height, 300) * 0.78),
            height: Math.round(Math.min(width, height, 300) * 0.78),
          }),
          aspectRatio: 1,
        },
        (value) => {
          if (cameraRef.current !== "running" || decoded.current) return;
          decoded.current = true;
          void stopCamera().then(() => onToken(value));
        },
        () => {
          /* per-frame decode misses are noisy — ignore */
        },
      );
      if (cancelled.current || !mounted.current || document.hidden) {
        await instance.stop();
        instance.clear();
        update("stopped");
        return;
      }
      update("running");
    } catch (cause) {
      const message = String(cause);
      if (mounted.current) {
        if (/NotAllowed|Permission|denied/i.test(message)) {
          throw new Error("Camera permission was denied. Allow camera access, or enter the token below.");
        }
        if (/NotFound|no cameras/i.test(message)) {
          throw new Error("No camera was found. Enter the current attendance token below.");
        }
        throw new Error("Unable to start the camera. Use the attendance token option below.");
      }
      try {
        scanner.current?.clear();
      } catch {
        /* Keep the manual fallback available. */
      }
      update("stopped");
    }
  }

  function handleStart() {
    startCamera().catch((e: unknown) => {
      update("stopped");
      onCameraError(e instanceof Error ? e.message : "Unable to start the camera.");
    });
  }

  const [cameraError, setCameraError] = useState<string | null>(null);

  function onCameraError(message: string) {
    setCameraError(message);
  }

  return (
    <div className="scan-card">
      <div className="scan-card__head">
        <h2>
          <ScanLine size={18} /> Session check-in
        </h2>
        <span
          className={`scan-chip ${camera === "running" ? "scan-chip--live" : ""}`}
        >
          {camera === "running" ? "Camera scanning" : "Ready"}
        </span>
      </div>

      <p className="scan-card__lead">
        Point your camera at the trainer&apos;s QR code. Attendance and learning
        hours are recorded automatically — once per session.
      </p>

      {camera === "stopped" && (
        <div className="scan-empty">
          <QrCode size={44} strokeWidth={1.25} />
          <p>{cameraError ?? "Your camera is only used to scan the session QR code."}</p>
        </div>
      )}

      <div className="scan-reader" hidden={camera === "stopped"}>
        <div id={readerId} />
        <p className="scan-reader__hint">Keep the full QR code within the camera view.</p>
      </div>

      <div className="scan-actions">
        <button
          className="btn btn--primary"
          disabled={disabled || camera !== "stopped"}
          onClick={handleStart}
        >
          <Camera size={16} />
          {camera === "starting" ? "Opening camera…" : "Scan QR code"}
        </button>
        {camera === "running" && (
          <button className="btn" onClick={() => void stopCamera()}>
            Stop camera
          </button>
        )}
      </div>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export function ScanAttendancePage() {
  const { user, isAuthenticated } = useAuth();
  const [token, setToken] = useState("");
  const [manual, setManual] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ScanResult | null>(null);
  const [history, setHistory] = useState<LearnerHistory | null>(null);
  const [historyError, setHistoryError] = useState("");

  const refreshHistory = useCallback(async (signal?: AbortSignal) => {
    setHistoryError("");
    try {
      setHistory(await fetchAttendanceHistory(signal));
    } catch (e: unknown) {
      if (axios.isCancel(e)) return;
      setHistoryError(attendanceError(e));
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated || !user) return;
    const controller = new AbortController();
    void refreshHistory(controller.signal);
    return () => controller.abort();
  }, [isAuthenticated, user, refreshHistory]);

  async function submitToken(rawToken: string) {
    const value = rawToken.trim();
    if (!value || busy) return;
    setBusy(true);
    setError("");
    try {
      const scanned = await scanAttendance(value);
      setResult(scanned);
      setToken("");
      setManual(false);
      await refreshHistory();
    } catch (e: unknown) {
      setError(attendanceError(e));
      await refreshHistory();
    } finally {
      setBusy(false);
    }
  }

  const disabled = busy || !isAuthenticated;

  return (
    <div className="workspace-stack">
      <header className="workspace-intro">
        <h1>Session check-in</h1>
        <p>
          {user && user.name !== "Preview user"
            ? `Hi ${user.name.split(" ")[0]} — scan your trainer's QR code to record attendance for the live session.`
            : "Scan your trainer's QR code to record attendance."}
        </p>
      </header>

      {error && <div className="scan-alert" role="alert">{error}</div>}

      <div className="scan-grid">
        <div>
          <CameraScanner onToken={t => void submitToken(t)} disabled={disabled} />

          <details
            className="scan-manual"
            open={manual}
            onToggle={e => setManual(e.currentTarget.open)}
          >
            <summary>Can&apos;t use your camera? Enter an attendance token</summary>
            <form
              className="scan-manual__form"
              onSubmit={e => {
                e.preventDefault();
                void submitToken(token);
              }}
            >
              <label htmlFor="attendance-token">Attendance token</label>
              <textarea
                id="attendance-token"
                value={token}
                onChange={e => setToken(e.target.value)}
                maxLength={1024}
                rows={3}
                placeholder="Paste the current token shared by your trainer"
                required
              />
              <button className="btn" type="submit" disabled={disabled}>
                {busy ? "Recording attendance…" : "Submit token"}
              </button>
            </form>
          </details>

          <p className="scan-note">
            <ShieldCheck size={15} /> Attendance and learning credit are recorded once
            per session, only while it is ongoing.
          </p>
        </div>

        <div>
          {result && (
            <div className="scan-result" role="status">
              <CheckCircle2 size={40} className="scan-result__icon" />
              <h3>You&apos;re checked in</h3>
              <p className="scan-result__title">{result.sessionTitle}</p>
              <dl className="scan-result__meta">
                <div>
                  <dt>Trainer</dt>
                  <dd>{result.trainerName}</dd>
                </div>
                <div>
                  <dt>Marked at</dt>
                  <dd>{dateTime(result.markedAt)}</dd>
                </div>
                <div>
                  <dt>Status</dt>
                  <dd>{result.attendanceStatus}</dd>
                </div>
                <div>
                  <dt>Credited</dt>
                  <dd>
                    {result.creditedHours} learning hour{result.creditedHours === 1 ? "" : "s"}
                  </dd>
                </div>
              </dl>
            </div>
          )}

          <div className="scan-history">
            <div className="scan-history__head">
              <h3>
                <CalendarCheck size={16} /> My attendance
              </h3>
              {history && (
                <span className="scan-history__totals">
                  <strong>{history.totalSessions}</strong> session
                  {history.totalSessions === 1 ? "" : "s"}
                  <span className="scan-history__sep" />
                  <strong>{history.totalHours}</strong> hour
                  {history.totalHours === 1 ? "" : "s"}
                </span>
              )}
            </div>

            {historyError && <p className="scan-alert" role="alert">{historyError}</p>}
            {!history && !historyError && <Spinner label="Loading attendance" />}

            {history && history.records.length === 0 && (
              <p className="scan-history__empty">
                No attendance recorded yet. Scan a QR code during your next live session.
              </p>
            )}

            {history && history.records.length > 0 && (
              <ul className="scan-history__list">
                {history.records.map(r => (
                  <li key={`${r.sessionId}-${r.markedAt}`} className="scan-history__row">
                    <div>
                      <p className="scan-history__title">{r.sessionTitle}</p>
                      <p className="scan-history__meta">
                        <Clock size={12} /> {dateTime(r.trainingDate)} · {r.trainerName}
                      </p>
                    </div>
                    <span className="scan-history__badge scan-history__badge--present">
                      {r.attendanceStatus}
                    </span>
                    <span className="scan-history__credit">
                      {r.creditedMinutes} min
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
