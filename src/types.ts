export type TraceEventKind =
  | 'session_start'
  | 'session_end'
  | 'click'
  | 'pointer_down'
  | 'pointer_up'
  | 'pointer_move'
  | 'scroll'
  | 'keydown'
  | 'keyup'
  | 'input'
  | 'focus'
  | 'blur'
  | 'visibility'
  | 'resize'
  | 'custom';

export interface TracePrivacyOptions {
  recordText?: boolean;
  recordInputValues?: boolean;
  includeSelectors?: boolean;
}

export interface TraceCaptureOptions {
  pointerMoveSampleMs?: number;
  scrollSampleMs?: number;
}

export interface TraceOptions {
  project?: string;
  privacy?: TracePrivacyOptions;
  capture?: TraceCaptureOptions;
}

export interface TraceStartMetadata {
  task?: string;
  userId?: string;
  labels?: string[];
  meta?: Record<string, unknown>;
}

export interface TraceEvent {
  id: string;
  kind: TraceEventKind;
  name?: string;
  sessionId: string;
  ts: string;
  sinceStartMs: number;
  x?: number;
  y?: number;
  dx?: number;
  dy?: number;
  scrollX?: number;
  scrollY?: number;
  width?: number;
  height?: number;
  key?: string;
  value?: string;
  valueLength?: number;
  target?: string;
  hidden?: boolean;
  meta?: Record<string, unknown>;
}

export interface TraceSummary {
  project?: string;
  task?: string;
  durationMs: number;
  totalEvents: number;
  counts: Partial<Record<TraceEventKind, number>>;
  firstEventTs: string;
  lastEventTs: string;
}

export interface TraceSession {
  id: string;
  project?: string;
  startedAt: string;
  endedAt: string;
  durationMs: number;
  metadata: TraceStartMetadata;
  summary: TraceSummary;
  events: TraceEvent[];
}
