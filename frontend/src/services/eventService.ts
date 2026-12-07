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
  eventId: number;         // backend field name (eventId, not sessionId)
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

interface EventsResponse {
  message: string;
  data: Event[];
}

export async function fetchEvents(signal?: AbortSignal): Promise<Event[]> {
  const res = await api.get<EventsResponse>("/events", { signal });
  return res.data.data;
}
