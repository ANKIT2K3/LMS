import { api } from "@/services/api"; // adjust path if api.ts lives elsewhere

export type TrainingMode = "ONLINE" | "OFFLINE";
export type ProgressStatus = "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";

export interface Trainer {
  id: number;
  name: string;
  email: string;
}

export interface CourseLocation {
  id: number;
  name: string;
  city: string;
}

export interface Course {
  id: number;
  title: string;
  description: string;
  trainingMode: TrainingMode;
  startDate: string;
  endDate: string;
  durationHours: number;
  status: string;
  progressStatus: ProgressStatus;
  trainer: Trainer;
  location: CourseLocation | null; // null for ONLINE courses
}

interface CoursesResponse {
  message: string;
  data: Course[];
}

// baseURL already contains "/api", so this calls GET {baseURL}/courses.
// If your backend route differs (e.g. "/learner/courses"), change only this string.
const COURSES_ENDPOINT = "/all-courses";

export async function fetchCourses(signal?: AbortSignal): Promise<Course[]> {
  const res = await api.get<CoursesResponse>(COURSES_ENDPOINT, { signal });
  return res.data.data;
}