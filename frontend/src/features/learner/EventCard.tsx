import { Link } from "react-router-dom";
import type { Event, ProgressStatus } from "@/services/eventService";
import "./catalog.css";

const STATUS_LABEL: Record<ProgressStatus, string> = {
  NOT_STARTED: "Not started",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
};

export const titleCase = (s: string) =>
  s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

/** Show single date if start and end are the same calendar day, otherwise a range. */
function fmtDateRange(startIso: string, endIso: string): string {
  const start = fmtDate(startIso)
  const end = fmtDate(endIso)
  return start === end ? start : `${start} – ${end}`
}

const BANNER_COLORS = [
  "course-card__banner--color-0",
  "course-card__banner--color-1",
  "course-card__banner--color-2",
  "course-card__banner--color-3",
  "course-card__banner--color-4",
  "course-card__banner--color-5",
];

export function EventCard({ event }: { event: Event }) {
  const { eventId, title, description, trainingMode, durationHours, progressStatus, location, trainer } =
    event;
  const isOffline = trainingMode === "OFFLINE";
  const colorClass = BANNER_COLORS[eventId % BANNER_COLORS.length];

  return (
    <Link to={`catalog/${eventId}`} className="course-card">
      <div className={`course-card__banner ${colorClass}`}>
        <span className="pill pill--dark" style={{ marginLeft: "auto" }}>
          {isOffline ? "Offline" : "Online"}
        </span>
      </div>

      <div className="course-card__body">
        <h3 className="course-card__title">{title}</h3>
        <p className="course-card__desc">{description}</p>

        <p className="course-card__meta">
          {durationHours}h · {fmtDateRange(event.startAt, event.endAt)}
        </p>
        <p className="course-card__meta">Trainer: {trainer.name}</p>

        {isOffline && location && (
          <p className="course-card__location">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12Z"
                stroke="currentColor"
                strokeWidth="2"
              />
              <circle cx="12" cy="10" r="2.5" stroke="currentColor" strokeWidth="2" />
            </svg>
            {location.name}, {titleCase(location.city)}
          </p>
        )}

        <div className="course-card__footer">
          <span className={`status status--${progressStatus.toLowerCase()}`}>
            {STATUS_LABEL[progressStatus]}
          </span>
        </div>
      </div>
    </Link>
  );
}
