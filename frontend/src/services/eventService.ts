import { api } from "@/services/api";

export type TrainingMode = "ONLINE" | "OFFLINE";
export type ProgressStatus = "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";

export interface Trainer {
  id: number;
  name: string;
  email: string;
}

export interface EventLocation {
  id: number;
  name: string;
  city: string;
}

/** Matches the backend EventDetail record for standalone events */
export interface Event {
  eventId: number;
  title: string;
  description: string;
  trainingMode: TrainingMode;
  startAt: string;
  endAt: string;
  durationHours: number;
  status: string;
  progressStatus: ProgressStatus;
  trainer: Trainer;
  location: EventLocation | null;
  venue: string | null;
}

/** Matches the backend SessionDetail record (cohort sessions + events) */
export interface SessionItem {
  sessionId: number;
  title: string;
  description: string;
  trainingMode: TrainingMode;
  startAt: string;
  endAt: string;
  durationHours: number;
  status: string;
  progressStatus: ProgressStatus;
  trainer: Trainer;
  location: EventLocation | null;
  venue: string | null;
  meetingUrl: string | null;
  cohort: {
    id: number;
    title: string;
  } | null;
}

interface EventsResponse {
  message: string;
  data: Event[];
}

interface SessionsResponse {
  message: string;
  data: SessionItem[];
}

export async function fetchEvents(signal?: AbortSignal): Promise<Event[]> {
  const res = await api.get<EventsResponse>("/events", { signal });
  return res.data.data;
}

export async function fetchSessions(signal?: AbortSignal): Promise<SessionItem[]> {
  const res = await api.get<SessionsResponse>("/sessions", { signal });
  return res.data.data;
}
