import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { api } from "@/services/api";
import { fetchCourses, type Course, type TrainingMode } from "@/services/courseService";
import { CourseCard, titleCase } from "./CourseCard";
import "./catalog.css";

type ModeFilter = "all" | TrainingMode;
type EnrolledFilter = "all" | "enrolled" | "not-enrolled";

const MODE_FILTERS: { value: ModeFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "ONLINE", label: "Online" },
  { value: "OFFLINE", label: "Offline" },
];

const ENROLLED_FILTERS: { value: EnrolledFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "enrolled", label: "Enrolled" },
  { value: "not-enrolled", label: "Not enrolled" },
];

export function CourseCatalogPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<ModeFilter>("all");
  const [city, setCity] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [enrolled, setEnrolled] = useState<EnrolledFilter>("all");
  const [enrolledCourseIds, setEnrolledCourseIds] = useState<Set<number> | null>(null);
  const [enrollmentLoading, setEnrollmentLoading] = useState(true);
  const [enrollmentError, setEnrollmentError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchCourses(controller.signal)
      .then(setCourses)
      .catch((e: unknown) => {
        if (axios.isCancel(e)) return;
        if (axios.isAxiosError(e)) {
          setError(`Failed to load courses (${e.response?.status ?? "network error"})`);
        } else {
          setError("Failed to load courses");
        }
      })
      .finally(() => setLoading(false));

    api
      .get<{ message: string; data: { courseId: number }[] }>("/learner/my-courses", {
        signal: controller.signal,
      })
      .then((response) => {
        setEnrolledCourseIds(new Set(response.data.data.map((course) => course.courseId)));
      })
      .catch((e: unknown) => {
        if (axios.isCancel(e)) return;
        if (axios.isAxiosError(e)) {
          setEnrollmentError(`Failed to load enrollment status (${e.response?.status ?? "network error"})`);
        } else {
          setEnrollmentError("Failed to load enrollment status");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setEnrollmentLoading(false);
      });

    return () => controller.abort();
  }, []);

  const cities = useMemo(
    () =>
      Array.from(
        new Set(
          courses
            .filter((c) => c.trainingMode === "OFFLINE" && c.location)
            .map((c) => c.location!.city)
        )
      ).sort(),
    [courses]
  );

  const handleModeChange = (value: ModeFilter) => {
    setMode(value);
    setCity("all");
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return courses.filter((c) => {
      if (mode !== "all" && c.trainingMode !== mode) return false;
      if (mode === "OFFLINE" && city !== "all" && c.location?.city !== city) return false;
      if (q && !`${c.title} ${c.description}`.toLowerCase().includes(q)) return false;
      const isEnrolled = enrolledCourseIds?.has(c.id) ?? false;
      if (enrolled !== "all" && enrolledCourseIds === null) return false;
      if (enrolled === "enrolled" && !isEnrolled) return false;
      if (enrolled === "not-enrolled" && isEnrolled) return false;
      return true;
    });
  }, [courses, mode, city, search, enrolled, enrolledCourseIds]);

  return (
    <div className="workspace-stack">
      {/* Page intro — same pattern as detail page */}
      <header className="workspace-intro">
        <div className="catalog__topbar">
          <div>
            <h1>Course catalog</h1>
            <p>Browse online courses and offline sessions across every skill area.</p>
          </div>
          <input
            type="search"
            className="catalog__search"
            placeholder="Search courses, skills…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </header>

      {/* Filters */}
      <div className="catalog__filters">
        <div className="chips" role="tablist" aria-label="Filter by mode">
          {MODE_FILTERS.map((f) => (
            <button
              key={f.value}
              role="tab"
              aria-selected={mode === f.value}
              className={`chip ${mode === f.value ? "chip--active" : ""}`}
              onClick={() => handleModeChange(f.value)}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="chips" role="tablist" aria-label="Filter by enrollment">
          {ENROLLED_FILTERS.map((f) => (
            <button
              key={f.value}
              role="tab"
              aria-selected={enrolled === f.value}
              className={`chip ${enrolled === f.value ? "chip--active" : ""}`}
              onClick={() => setEnrolled(f.value)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {mode === "OFFLINE" && (
        <div className="chips chips--secondary" aria-label="Filter by location">
          <span className="chips__label">Location:</span>
          {["all", ...cities].map((c) => (
            <button
              key={c}
              className={`chip chip--small ${city === c ? "chip--active" : ""}`}
              onClick={() => setCity(c)}
            >
              {c === "all" ? "All locations" : titleCase(c)}
            </button>
          ))}
        </div>
      )}

      {/* States */}
      {loading && <p className="catalog__empty">Loading courses…</p>}
      {error && <p className="catalog__empty catalog__empty--error">{error}</p>}
      {enrollmentError && (
        <p className="catalog__empty catalog__empty--error">
          {enrollmentError}. Enrolled and Not enrolled filters are unavailable.
        </p>
      )}
      {enrolled !== "all" && enrollmentLoading && (
        <p className="catalog__empty">Loading enrollment status…</p>
      )}
      {!loading && !error && !enrollmentLoading && !enrollmentError && filtered.length === 0 && (
        <p className="catalog__empty">No courses match your filters.</p>
      )}

      {/* Grid */}
      <div className="catalog__grid">
        {filtered.map((course) => (
          <CourseCard key={course.id} course={course} />
        ))}
      </div>
    </div>
  );
}
