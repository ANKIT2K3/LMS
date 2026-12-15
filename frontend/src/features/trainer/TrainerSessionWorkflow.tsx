import { useCallback, useEffect, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Check,
  FileText,
  PencilLine,
  Play,
  RefreshCw,
  Users,
  XCircle,
} from "lucide-react";
import { paths } from "@/app/paths";
import { Badge, Button, Card, CardBody, CardHeader } from "@/components/ui";
import { api } from "@/services/api";
import { AssignLearners } from "./AssignLearners";
import {
  apiMessage,
  formatDateTime,
  label,
  toLocalInput,
} from "./trainer-utils";
import type { EnrollmentRow, ProgressStatus, Session } from "./trainer-utils";
import "./trainer-extras.css";

type MaterialType = "DOCUMENT" | "SLIDE" | "VIDEO" | "LINK";
const MATERIAL_TYPES: { value: MaterialType; label: string }[] = [
  { value: "DOCUMENT", label: "Document" },
  { value: "SLIDE", label: "Slides" },
  { value: "VIDEO", label: "Video" },
  { value: "LINK", label: "Link" },
];
type Material = {
  id: number;
  sessionId?: number;
  title: string;
  materialUrl: string;
  materialType: MaterialType | string;
  sortOrder: number;
};

const sessionBase = (id?: string | number) => `/trainer/sessions/${id ?? ""}`;
const statusTone = (status: string) =>
  status === "COMPLETED"
    ? "success"
    : status === "CANCELLED"
      ? "danger"
      : status === "ONGOING"
        ? "warning"
        : "neutral";

/** One fetch of GET /trainer/sessions/{id}, shared by the page header and the page body. */
function useSession() {
  const { sessionId } = useParams();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const reload = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get<Session>(sessionBase(sessionId));
      setSession(data);
    } catch (e) {
      setSession(null);
      setError(apiMessage(e));
    } finally {
      setLoading(false);
    }
  }, [sessionId]);
  useEffect(() => {
    void reload();
  }, [reload]);
  return { session, loading, error, sessionId, reload };
}
type SessionCtx = ReturnType<typeof useSession>;

function WorkflowShell({
  title,
  ctx,
  children,
}: {
  title: string;
  ctx: SessionCtx;
  children: ReactNode;
}) {
  const { session, loading, error, sessionId, reload } = ctx;
  const base = `${paths.trainer}/sessions/${sessionId ?? ""}`;
  return (
    <div className="workspace-stack trainer-page">
      <header className="workspace-intro">
        <Link
          to={`${paths.trainer}/sessions`}
          className="trainer-workflow-back"
        >
          <ArrowLeft size={15} /> Back to sessions
        </Link>
        <h1>{title}</h1>
        <p>
          {session?.title ??
            (loading ? "Loading session…" : "Session workspace")}
        </p>
      </header>
      {error && (
        <div className="trainer-workflow-message" role="status">
          <span>{error}</span>
          <Button variant="lite" onClick={() => void reload()}>
            <RefreshCw size={14} /> Retry
          </Button>
        </div>
      )}
      {session && (
        <div className="trainer-workflow-banner">
          <div>
            <Badge tone="success">{session.trainingMode}</Badge>
            <h2>{session.title}</h2>
            <p>
              {session.courseTitle || "Standalone event"} ·{" "}
              {formatDateTime(session.startAt)} ·{" "}
              {session.venue || session.meetingLink || "Location not set"}
            </p>
          </div>
          <div className="trainer-workflow-capacity">
            <strong>{session.capacity ?? "—"}</strong>
            <span>Capacity</span>
          </div>
        </div>
      )}
      <nav className="trainer-workflow-nav" aria-label="Session actions">
        <Link to={base}>Overview</Link>
        <Link to={`${base}/check-in`}>Check-in</Link>
        <Link to={`${base}/completion`}>Mark completion</Link>
        <Link to={`${base}/materials`}>Materials</Link>
        <Link to={`${base}/report`}>Summary</Link>
        <Link to={`${paths.trainer}/feedback?session=${sessionId ?? ""}`}>
          Feedback
        </Link>
      </nav>
      {children}
    </div>
  );
}

function LoadState({
  loading,
  error,
  empty,
}: {
  loading: boolean;
  error: string;
  empty: string;
}) {
  if (loading)
    return (
      <p className="trainer-workflow-empty" role="status">
        Loading live data…
      </p>
    );
  if (error)
    return (
      <p className="trainer-workflow-empty" role="status">
        {error}
      </p>
    );
  return <p className="trainer-workflow-empty">{empty}</p>;
}

/** Learners for a session: cohort sessions use the cohort roster, events use the event roster. */
function rosterPath(session: Session) {
  return session.courseId
    ? `/trainer/courses/${session.courseId}/enrollments`
    : `/trainer/events/${session.id}/enrollments`;
}

export function TrainerSessionDetailPage() {
  const ctx = useSession();
  const { session, loading, reload } = ctx;
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [mode, setMode] = useState("ONLINE");
  const [venue, setVenue] = useState("");
  const [meetingLink, setMeetingLink] = useState("");
  const [startAt, setStartAt] = useState("");
  const [endAt, setEndAt] = useState("");
  const [capacity, setCapacity] = useState("");

  useEffect(() => {
    if (!session) return;
    setTitle(session.title);
    setDescription(session.description ?? "");
    setMode(session.trainingMode);
    setVenue(session.venue ?? "");
    setMeetingLink(session.meetingLink ?? "");
    setStartAt(toLocalInput(session.startAt));
    setEndAt(toLocalInput(session.endAt));
    setCapacity(session.capacity ? String(session.capacity) : "");
  }, [session]);

  const isEvent = session?.type === "EVENT" || session?.courseId == null;

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!session) return;
    if (new Date(endAt) <= new Date(startAt)) {
      setError("End time must be after start time.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await api.put(sessionBase(session.id), {
        title: title.trim(),
        description: description.trim() || null,
        trainingMode: isEvent ? mode : undefined, // a cohort session keeps its cohort's mode
        venue: mode === "OFFLINE" ? venue.trim() : null,
        meetingLink: mode === "ONLINE" ? meetingLink.trim() : null,
        startAt: new Date(startAt).toISOString(),
        endAt: new Date(endAt).toISOString(),
        capacity: capacity ? Number(capacity) : null,
      });
      setEditing(false);
      await reload();
    } catch (e) {
      setError(apiMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (
      !session ||
      !window.confirm(
        "Delete this session? Only scheduled sessions without learner records can be deleted; otherwise cancel it instead.",
      )
    )
      return;
    setError("");
    try {
      await api.delete(sessionBase(session.id));
      navigate(`${paths.trainer}/sessions`, { replace: true });
    } catch (e) {
      setError(apiMessage(e));
    }
  };

  /** start / complete / cancel map to POST /trainer/sessions/{id}/start|complete|cancel */
  const run = async (action: "start" | "complete" | "cancel") => {
    if (!session) return;
    if (
      action === "complete" &&
      !window.confirm("Mark this session as completed?")
    )
      return;
    if (action === "cancel" && !reason.trim()) {
      setError("Enter a reason for cancelling.");
      return;
    }
    setBusy(action);
    setError("");
    try {
      await api.post(
        `${sessionBase(session.id)}/${action}`,
        action === "cancel" ? { reason: reason.trim() } : undefined,
      );
      setCancelling(false);
      setReason("");
      await reload();
    } catch (e) {
      setError(apiMessage(e));
    } finally {
      setBusy("");
    }
  };

  return (
    <WorkflowShell title="Session detail" ctx={ctx}>
      {session ? (
        <>
          <div className="trainer-session-detail-card">
            <div>
              <Badge tone={statusTone(session.status)}>{session.status}</Badge>
              <h2>{session.title}</h2>
              <p>
                {session.courseTitle || "Standalone event"} ·{" "}
                {formatDateTime(session.startAt)} –{" "}
                {formatDateTime(session.endAt)}
              </p>
              <p>{session.description || "No session description provided."}</p>
              <p>
                {session.trainingMode === "ONLINE" ? (
                  session.meetingLink ? (
                    <a
                      href={session.meetingLink}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {session.meetingLink}
                    </a>
                  ) : (
                    "No meeting link"
                  )
                ) : (
                  session.venue || "No venue"
                )}
              </p>
              {session.status === "CANCELLED" && (
                <p>Cancelled: {session.cancelReason || "no reason recorded"}</p>
              )}
            </div>
            {session.status === "SCHEDULED" && (
              <div className="trainer-session-detail-actions">
                <Button variant="lite" onClick={() => setEditing((v) => !v)}>
                  <PencilLine size={15} />{" "}
                  {editing ? "Close editor" : "Edit session"}
                </Button>
                <Button variant="lite" onClick={() => void remove()}>
                  Delete session
                </Button>
              </div>
            )}
          </div>

          {(session.status === "SCHEDULED" || session.status === "ONGOING") && (
            <div className="trainer-lifecycle">
              {session.status === "SCHEDULED" && (
                <Button
                  onClick={() => void run("start")}
                  disabled={busy !== ""}
                >
                  <Play size={15} />{" "}
                  {busy === "start" ? "Starting…" : "Start session"}
                </Button>
              )}
              <Button
                variant="lite"
                onClick={() => void run("complete")}
                disabled={busy !== ""}
              >
                <Check size={15} />{" "}
                {busy === "complete" ? "Completing…" : "Mark session completed"}
              </Button>
              {session.status === "SCHEDULED" && (
                <Button
                  variant="lite"
                  onClick={() => setCancelling((v) => !v)}
                  disabled={busy !== ""}
                >
                  <XCircle size={15} /> Cancel session
                </Button>
              )}
              {cancelling && (
                <div className="trainer-lifecycle__cancel">
                  <input
                    value={reason}
                    maxLength={500}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Reason for cancelling (required)"
                    aria-label="Cancellation reason"
                  />
                  <Button
                    onClick={() => void run("cancel")}
                    disabled={busy !== ""}
                  >
                    {busy === "cancel" ? "Cancelling…" : "Confirm cancel"}
                  </Button>
                </div>
              )}
            </div>
          )}

          {error && (
            <p
              className="trainer-workflow-message trainer-workflow-message--error"
              role="alert"
            >
              {error}
            </p>
          )}

          {editing && (
            <Card>
              <CardHeader title="Update session" />
              <CardBody>
                <form className="trainer-workflow-report-form" onSubmit={save}>
                  <label htmlFor="s-title">Title</label>
                  <input
                    id="s-title"
                    required
                    maxLength={200}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                  <label htmlFor="s-desc">Description</label>
                  <textarea
                    id="s-desc"
                    rows={3}
                    maxLength={5000}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                  <label htmlFor="s-mode">Mode</label>
                  {isEvent ? (
                    <select
                      id="s-mode"
                      value={mode}
                      onChange={(e) => setMode(e.target.value)}
                    >
                      <option value="ONLINE">Online</option>
                      <option value="OFFLINE">Offline</option>
                    </select>
                  ) : (
                    <input
                      id="s-mode"
                      value={`${mode === "ONLINE" ? "Online" : "Offline"}`}
                      readOnly
                      disabled
                    />
                  )}
                  {mode === "ONLINE" ? (
                    <>
                      <label htmlFor="s-link">Meeting link</label>
                      <input
                        id="s-link"
                        type="url"
                        required
                        value={meetingLink}
                        onChange={(e) => setMeetingLink(e.target.value)}
                      />
                    </>
                  ) : (
                    <>
                      <label htmlFor="s-venue">Venue</label>
                      <input
                        id="s-venue"
                        required
                        maxLength={150}
                        value={venue}
                        onChange={(e) => setVenue(e.target.value)}
                      />
                    </>
                  )}
                  <label htmlFor="s-start">Start</label>
                  <input
                    id="s-start"
                    type="datetime-local"
                    required
                    value={startAt}
                    onChange={(e) => setStartAt(e.target.value)}
                  />
                  <label htmlFor="s-end">End</label>
                  <input
                    id="s-end"
                    type="datetime-local"
                    required
                    value={endAt}
                    onChange={(e) => setEndAt(e.target.value)}
                  />
                  <label htmlFor="s-cap">Capacity</label>
                  <input
                    id="s-cap"
                    type="number"
                    min="1"
                    value={capacity}
                    onChange={(e) => setCapacity(e.target.value)}
                  />
                  <Button type="submit" disabled={saving}>
                    {saving ? "Saving…" : "Save changes"}
                  </Button>
                </form>
              </CardBody>
            </Card>
          )}

          <div className="trainer-workflow-actions">
            <Link to={`${sessionBase(session.id)}/check-in`}>
              <Users />
              <strong>Check-in</strong>
              <span>View attendees and manage attendance</span>
            </Link>
            <Link to={`${sessionBase(session.id)}/completion`}>
              <Check />
              <strong>Mark completion</strong>
              <span>Update learner completion progress</span>
            </Link>
            <Link to={`${sessionBase(session.id)}/materials`}>
              <FileText />
              <strong>Materials</strong>
              <span>Share resources for this session</span>
            </Link>
          </div>

          <Card>
            <CardHeader
              title={isEvent ? "Learners" : "Roster"}
              description={
                isEvent
                  ? "Assign learners to this event and track them."
                  : "Learners enrolled in this session’s cohort."
              }
            />
            <CardBody>
              {isEvent ? (
                <AssignLearners
                  kind="event"
                  targetId={session.id}
                  canAssign={session.status === "SCHEDULED"}
                  blockedReason="Learners can only be assigned to scheduled events."
                />
              ) : (
                <Roster session={session} mode="overview" />
              )}
            </CardBody>
          </Card>
        </>
      ) : (
        <Card>
          <CardBody>
            <LoadState
              loading={loading}
              error=""
              empty="Session details are not available."
            />
          </CardBody>
        </Card>
      )}
    </WorkflowShell>
  );
}

/**
 * Check-in marks a learner IN_PROGRESS and completion marks them COMPLETED. Both call
 * PATCH /trainer/enrollments/{id}/progress, so they update the learner's real progress record.
 */
function Roster({
  session,
  mode,
}: {
  session: Session;
  mode: "overview" | "checkin" | "completion";
}) {
  const [items, setItems] = useState<EnrollmentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<number | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get<EnrollmentRow[]>(rosterPath(session));
      setItems(Array.isArray(data) ? data : []);
    } catch (e) {
      setItems([]);
      setError(apiMessage(e));
    } finally {
      setLoading(false);
    }
  }, [session]);
  useEffect(() => {
    void reload();
  }, [reload]);

  const update = async (row: EnrollmentRow, status: ProgressStatus) => {
    setBusy(row.enrollmentId);
    setError("");
    try {
      const { data } = await api.patch<EnrollmentRow>(
        `/trainer/enrollments/${row.enrollmentId}/progress`,
        { status },
      );
      setItems((old) =>
        old.map((r) => (r.enrollmentId === row.enrollmentId ? data : r)),
      );
    } catch (e) {
      setError(apiMessage(e));
    } finally {
      setBusy(null);
    }
  };

  if (loading || !items.length)
    return (
      <LoadState
        loading={loading}
        error={error}
        empty="No attendee records are available for this session yet."
      />
    );
  return (
    <div className="trainer-workflow-table-wrap">
      {error && (
        <p
          className="trainer-workflow-message trainer-workflow-message--error"
          role="alert"
        >
          {error}
        </p>
      )}
      <div className="trainer-workflow-table-head">
        <span>Learner</span>
        <span>Progress</span>
        <span>Action</span>
      </div>
      {items.map((person) => {
        const done = person.progressStatus === "COMPLETED";
        const started = done || person.progressStatus === "IN_PROGRESS";
        return (
          <div className="trainer-workflow-table-row" key={person.enrollmentId}>
            <div>
              <strong>{person.learnerName}</strong>
              <small>{person.learnerEmail}</small>
            </div>
            <Badge tone={done ? "success" : "neutral"}>
              {label(person.progressStatus)}
            </Badge>
            {mode === "overview" ? (
              <span>—</span>
            ) : (
              <Button
                disabled={
                  busy === person.enrollmentId ||
                  (mode === "checkin" ? started : done)
                }
                onClick={() =>
                  void update(
                    person,
                    mode === "checkin" ? "IN_PROGRESS" : "COMPLETED",
                  )
                }
              >
                {busy === person.enrollmentId
                  ? "Saving…"
                  : mode === "checkin"
                    ? "Check in"
                    : "Mark complete"}
              </Button>
            )}
          </div>
        );
      })}
      <Button variant="lite" onClick={() => void reload()}>
        Refresh attendees
      </Button>
    </div>
  );
}

export function TrainerCheckInPage() {
  const ctx = useSession();
  return (
    <WorkflowShell title="Live check-in" ctx={ctx}>
      <Card>
        <CardHeader
          title="Attendee check-in"
          description="Mark attendance manually. Checking a learner in sets their progress to In progress."
        />
        <CardBody>
          {ctx.session ? (
            <Roster session={ctx.session} mode="checkin" />
          ) : (
            <LoadState
              loading={ctx.loading}
              error=""
              empty="Session details are not available."
            />
          )}
        </CardBody>
      </Card>
    </WorkflowShell>
  );
}

export function TrainerCompletionPage() {
  const ctx = useSession();
  return (
    <WorkflowShell title="Mark completion" ctx={ctx}>
      <Card>
        <CardHeader
          title="Attendee completion"
          description="Mark each assigned learner as completed"
        />
        <CardBody>
          {ctx.session ? (
            <Roster session={ctx.session} mode="completion" />
          ) : (
            <LoadState
              loading={ctx.loading}
              error=""
              empty="Session details are not available."
            />
          )}
        </CardBody>
      </Card>
    </WorkflowShell>
  );
}

export function TrainerMaterialsPage() {
  const ctx = useSession();
  const { sessionId = "" } = useParams();
  const [items, setItems] = useState<Material[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [type, setType] = useState<MaterialType>("DOCUMENT");
  const [order, setOrder] = useState("");
  const [editing, setEditing] = useState<number | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get<Material[]>(
        `${sessionBase(sessionId)}/materials`,
      );
      setItems(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(apiMessage(e));
    } finally {
      setLoading(false);
    }
  }, [sessionId]);
  useEffect(() => {
    void reload();
  }, [reload]);

  const clear = () => {
    setTitle("");
    setUrl("");
    setType("DOCUMENT");
    setOrder("");
    setEditing(null);
  };
  const save = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    const body = {
      title: title.trim(),
      materialUrl: url.trim(),
      materialType: type,
      sortOrder: order ? Number(order) : null,
    };
    try {
      if (editing)
        await api.put(`${sessionBase(sessionId)}/materials/${editing}`, body);
      else await api.post(`${sessionBase(sessionId)}/materials`, body);
      clear();
      await reload();
    } catch (e) {
      setError(apiMessage(e));
    }
  };
  const remove = async (id: number) => {
    if (!window.confirm("Delete this material?")) return;
    try {
      await api.delete(`${sessionBase(sessionId)}/materials/${id}`);
      await reload();
    } catch (e) {
      setError(apiMessage(e));
    }
  };
  const typeLabel = (value: string) =>
    MATERIAL_TYPES.find((t) => t.value === value)?.label ?? value;

  return (
    <WorkflowShell title="Session materials" ctx={ctx}>
      <Card>
        <CardHeader
          title="Session materials"
          description="Add, view, edit and delete the documents, slides, videos and links learners get for this session."
        />
        <CardBody>
          {error && (
            <p
              role="alert"
              className="trainer-workflow-message trainer-workflow-message--error"
            >
              {error}
            </p>
          )}
          <form className="trainer-workflow-report-form" onSubmit={save}>
            <label htmlFor="m-title">Title</label>
            <input
              id="m-title"
              required
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Slides, handout, recording…"
            />
            <label htmlFor="m-url">Link (URL)</label>
            <input
              id="m-url"
              required
              type="url"
              maxLength={500}
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://..."
            />
            <label htmlFor="m-type">Type</label>
            <select
              id="m-type"
              value={type}
              onChange={(e) => setType(e.target.value as MaterialType)}
            >
              {MATERIAL_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
            <div className="trainer-lifecycle">
              <Button type="submit">
                {editing ? "Update material" : "Add material"}
              </Button>
              {editing && (
                <Button variant="lite" onClick={clear}>
                  Cancel editing
                </Button>
              )}
            </div>
          </form>
          {loading ? (
            <LoadState loading error="" empty="" />
          ) : (
            <>
              {items.map((item) => (
                <div className="trainer-workflow-materials" key={item.id}>
                  <div>
                    <FileText size={20} />
                    <div>
                      <strong>{item.title}</strong>
                      <small>
                        {typeLabel(item.materialType)} · order {item.sortOrder}
                      </small>
                    </div>
                    <a href={item.materialUrl} target="_blank" rel="noreferrer">
                      Open
                    </a>
                    <Button
                      variant="lite"
                      onClick={() => {
                        setEditing(item.id);
                        setTitle(item.title);
                        setUrl(item.materialUrl);
                        setType(
                          (item.materialType as MaterialType) ?? "DOCUMENT",
                        );
                        setOrder(String(item.sortOrder));
                      }}
                    >
                      Edit
                    </Button>
                    <Button variant="lite" onClick={() => void remove(item.id)}>
                      Delete
                    </Button>
                  </div>
                </div>
              ))}
              {items.length === 0 && (
                <p>No materials have been added to this session yet.</p>
              )}
            </>
          )}
        </CardBody>
      </Card>
    </WorkflowShell>
  );
}

export function TrainerReportPage() {
  const ctx = useSession();
  const { session, loading } = ctx;
  const [roster, setRoster] = useState<EnrollmentRow[] | null>(null);
  useEffect(() => {
    if (!session) return;
    api
      .get<EnrollmentRow[]>(rosterPath(session))
      .then(({ data }) => setRoster(Array.isArray(data) ? data : []))
      .catch(() => setRoster(null));
  }, [session]);
  const count = (status: string) =>
    roster?.filter((r) => r.progressStatus === status).length ?? 0;

  return (
    <WorkflowShell title="Session summary" ctx={ctx}>
      <Card>
        <CardHeader
          title="Session information"
          description="Live details retrieved from the session API."
        />
        <CardBody>
          {loading ? (
            <p>Loading session…</p>
          ) : session ? (
            <>
              <div className="trainer-cohort-detail">
                <span>
                  <b>Title:</b> {session.title}
                </span>
                <span>
                  <b>Cohort:</b> {session.courseTitle || "Standalone event"}
                </span>
                <span>
                  <b>Status:</b> {session.status}
                </span>
                <span>
                  <b>Mode:</b> {session.trainingMode}
                </span>
                <span>
                  <b>Start:</b> {formatDateTime(session.startAt)}
                </span>
                <span>
                  <b>End:</b> {formatDateTime(session.endAt)}
                </span>
                <span>
                  <b>Venue / link:</b>{" "}
                  {session.venue || session.meetingLink || "—"}
                </span>
                {session.status === "CANCELLED" && (
                  <span>
                    <b>Cancelled because:</b> {session.cancelReason || "—"}
                  </span>
                )}
              </div>
              {roster && (
                <div className="trainer-cohort-detail">
                  <span>
                    <b>Learners:</b> {roster.length}
                  </span>
                  <span>
                    <b>Not started:</b> {count("NOT_STARTED")}
                  </span>
                  <span>
                    <b>In progress:</b> {count("IN_PROGRESS")}
                  </span>
                  <span>
                    <b>Completed:</b> {count("COMPLETED")}
                  </span>
                </div>
              )}
            </>
          ) : (
            <p>Session information is not available.</p>
          )}
        </CardBody>
      </Card>
    </WorkflowShell>
  );
}
