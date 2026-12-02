import { Link } from "react-router-dom";
import type { Course, ProgressStatus } from "@/services/courseService";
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

export function CourseCard({ course }: { course: Course }) {
  const { id, title, description, trainingMode, durationHours, progressStatus, location, trainer } =
    course;
  const isOffline = trainingMode === "OFFLINE";

  return (
    <Link to={String(id)} className="course-card">
      <div className={`course-card__banner ${isOffline ? "course-card__banner--offline" : ""}`}>
        <span className="pill pill--light">{isOffline ? "Instructor-led" : "Self-paced"}</span>
        <span className="pill pill--dark">{isOffline ? "Offline" : "Online"}</span>
      </div>

      <div className="course-card__body">
        <h3 className="course-card__title">{title}</h3>
        <p className="course-card__desc">{description}</p>

        <p className="course-card__meta">
          {durationHours}h · {fmtDate(course.startDate)} – {fmtDate(course.endDate)}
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