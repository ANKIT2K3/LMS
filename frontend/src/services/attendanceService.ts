import { api } from "@/services/api";

/** Matches the backend ScanResult record */
export interface ScanResult {
  sessionId: number;
  sessionTitle: string;
  trainerName: string;
  learnerName: string;
  markedAt: string;
  attendanceStatus: string;
  creditedMinutes: number;
  creditedHours: number;
}

/** Matches the backend HistoryRow record */
export interface AttendanceHistoryRow {
  sessionId: number;
  sessionTitle: string;
  trainerName: string;
  trainingDate: string;
  markedAt: string;
  attendanceStatus: string;
  creditedMinutes: number;
}

/** Matches the backend LearnerHistory record */
export interface LearnerHistory {
  learnerName: string;
  totalSessions: number;
  totalMinutes: number;
  totalHours: number;
  records: AttendanceHistoryRow[];
}

/** Matches the backend QrView record (trainer endpoint) */
export interface AttendanceQrView {
  token: string;
  qrImageDataUrl: string;
  expiresAt: string;
  serverTime: string;
  validForSeconds: number;
}

export interface TrainerSessionAttendance {
  sessionId: number;
  status: "SCHEDULED" | "ONGOING" | "COMPLETED" | "CANCELLED";
  durationMinutes: number;
  presentCount: number;
  totalHours: number;
  records: {
    learnerId: number;
    learnerName: string;
    employeeCode: string | null;
    markedAt: string;
    attendanceStatus: string;
    creditedMinutes: number;
  }[];
}

interface Envelope<T> {
  message: string;
  data: T;
}

/** Extracts the human-readable error message from an Axios error. */
export function attendanceError(error: unknown): string {
  const anyError = error as { response?: { data?: { error?: string; message?: string } }; message?: string };
  return (
    anyError?.response?.data?.error
    || anyError?.response?.data?.message
    || anyError?.message
    || "Something went wrong. Please try again."
  );
}

export async function scanAttendance(token: string, signal?: AbortSignal): Promise<ScanResult> {
  const res = await api.post<Envelope<ScanResult>>(
    "/learner/attendance/scan",
    { token },
    { signal, timeout: 15_000 },
  );
  return res.data.data;
}

export async function fetchAttendanceHistory(signal?: AbortSignal): Promise<LearnerHistory> {
  const res = await api.get<Envelope<LearnerHistory>>("/learner/attendance/history", { signal });
  return res.data.data;
}

export async function fetchAttendanceQr(sessionId: number, signal?: AbortSignal): Promise<AttendanceQrView> {
  const res = await api.get<Envelope<AttendanceQrView>>(
    `/trainer/sessions/${sessionId}/attendance-qr`,
    { signal },
  );
  return res.data.data;
}

export async function fetchSessionAttendance(sessionId: number, signal?: AbortSignal): Promise<TrainerSessionAttendance> {
  const res = await api.get<Envelope<TrainerSessionAttendance>>(
    `/trainer/sessions/${sessionId}/attendance`,
    { signal },
  );
  return res.data.data;
}
