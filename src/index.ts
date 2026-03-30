import type {
  TraceCaptureOptions,
  TraceEvent,
  TraceEventKind,
  TraceOptions,
  TracePrivacyOptions,
  TraceSession,
  TraceStartMetadata,
  TraceSummary
} from './types.js';
import { eventsToCSV, summaryToCSV } from './csv.js';
import { clampMin, createId, nowIso, selectorFor, throttle } from './utils.js';

const DEFAULT_PRIVACY: Required<TracePrivacyOptions> = {
  recordText: false,
  recordInputValues: false,
  includeSelectors: true
};

const DEFAULT_CAPTURE: Required<TraceCaptureOptions> = {
  pointerMoveSampleMs: 120,
  scrollSampleMs: 150
};

export class TraceLab {
  readonly options: TraceOptions;
  private readonly privacy: Required<TracePrivacyOptions>;
  private readonly capture: Required<TraceCaptureOptions>;

  private attachedTarget: EventTarget | null = null;
  private listeners: Array<() => void> = [];
  private events: TraceEvent[] = [];
  private sessionId: string | null = null;
  private startedAtMs: number | null = null;
  private startedAtIso: string | null = null;
  private startMetadata: TraceStartMetadata = {};

  constructor(options: TraceOptions = {}) {
    this.options = options;
    this.privacy = { ...DEFAULT_PRIVACY, ...options.privacy };
    this.capture = {
      ...DEFAULT_CAPTURE,
      ...options.capture,
      pointerMoveSampleMs: clampMin(options.capture?.pointerMoveSampleMs, 16, DEFAULT_CAPTURE.pointerMoveSampleMs),
      scrollSampleMs: clampMin(options.capture?.scrollSampleMs, 16, DEFAULT_CAPTURE.scrollSampleMs)
    };
  }

  start(metadata: TraceStartMetadata = {}): string {
    if (this.sessionId) {
      throw new Error('TraceLab session already started. Call stop() before starting again.');
    }

    this.sessionId = createId('session');
    this.startedAtMs = Date.now();
    this.startedAtIso = nowIso();
    this.events = [];
    this.startMetadata = metadata;

    this.pushEvent('session_start', {
      meta: {
        project: this.options.project,
        task: metadata.task,
        userId: metadata.userId,
        labels: metadata.labels,
        ...metadata.meta
      }
    });

    return this.sessionId;
  }

  attach(target: EventTarget = document): void {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      throw new Error('TraceLab.attach() requires a browser environment.');
    }

    this.detach();
    this.attachedTarget = target;

    const onClick = (event: Event) => this.recordPointerLike('click', event);
    const onPointerDown = (event: Event) => this.recordPointerLike('pointer_down', event);
    const onPointerUp = (event: Event) => this.recordPointerLike('pointer_up', event);
    const onPointerMove = throttle((event: Event) => this.recordPointerLike('pointer_move', event), this.capture.pointerMoveSampleMs);
    const onScroll = throttle(() => {
      if (!this.sessionId) return;
      this.pushEvent('scroll', {
        scrollX: window.scrollX,
        scrollY: window.scrollY,
        width: window.innerWidth,
        height: window.innerHeight
      });
    }, this.capture.scrollSampleMs);

    const onKeyDown = (event: Event) => this.recordKeyboard('keydown', event as KeyboardEvent);
    const onKeyUp = (event: Event) => this.recordKeyboard('keyup', event as KeyboardEvent);
    const onInput = (event: Event) => this.recordInput(event);
    const onFocusIn = (event: Event) => this.pushEvent('focus', { target: this.selectorOrUndefined(event.target) });
    const onFocusOut = (event: Event) => this.pushEvent('blur', { target: this.selectorOrUndefined(event.target) });
    const onVisibility = () => this.pushEvent('visibility', { hidden: document.hidden });
    const onResize = () =>
      this.pushEvent('resize', { width: window.innerWidth, height: window.innerHeight });

    this.addListener(target, 'click', onClick, true);
    this.addListener(target, 'pointerdown', onPointerDown, true);
    this.addListener(target, 'pointerup', onPointerUp, true);
    this.addListener(target, 'pointermove', onPointerMove, true);
    this.addListener(target, 'keydown', onKeyDown, true);
    this.addListener(target, 'keyup', onKeyUp, true);
    this.addListener(target, 'input', onInput, true);
    this.addListener(target, 'focusin', onFocusIn, true);
    this.addListener(target, 'focusout', onFocusOut, true);

    window.addEventListener('scroll', onScroll, { passive: true });
    this.listeners.push(() => window.removeEventListener('scroll', onScroll));

    document.addEventListener('visibilitychange', onVisibility);
    this.listeners.push(() => document.removeEventListener('visibilitychange', onVisibility));

    window.addEventListener('resize', onResize);
    this.listeners.push(() => window.removeEventListener('resize', onResize));
  }

  detach(): void {
    for (const cleanup of this.listeners.splice(0)) cleanup();
    this.attachedTarget = null;
  }

  mark(name: string, meta: Record<string, unknown> = {}): void {
    this.pushEvent('custom', { name, meta });
  }

  stop(): TraceSession {
    if (!this.sessionId || !this.startedAtIso || this.startedAtMs === null) {
      throw new Error('No active TraceLab session. Call start() first.');
    }

    this.pushEvent('session_end');

    const endedAt = nowIso();
    const durationMs = Date.now() - this.startedAtMs;
    const summary = this.buildSummary(durationMs);
    const session: TraceSession = {
      id: this.sessionId,
      project: this.options.project,
      startedAt: this.startedAtIso,
      endedAt,
      durationMs,
      metadata: this.startMetadata,
      summary,
      events: [...this.events]
    };

    this.sessionId = null;
    this.startedAtIso = null;
    this.startedAtMs = null;
    this.startMetadata = {};

    return session;
  }

  getEvents(): TraceEvent[] {
    return [...this.events];
  }

  toJSON(space = 2): string {
    return JSON.stringify(this.events, null, space);
  }

  eventsToCSV(): string {
    return eventsToCSV(this.events);
  }

  sessionToCSV(session: TraceSession): string {
    return summaryToCSV(session);
  }

  download(content: string, filename: string, mimeType = 'application/json'): void {
    if (typeof document === 'undefined') {
      throw new Error('download() requires a browser environment.');
    }

    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  private buildSummary(durationMs: number): TraceSummary {
    const counts = this.events.reduce<Partial<Record<TraceEventKind, number>>>((acc, event) => {
      acc[event.kind] = (acc[event.kind] ?? 0) + 1;
      return acc;
    }, {});

    return {
      project: this.options.project,
      task: this.startMetadata.task,
      durationMs,
      totalEvents: this.events.length,
      counts,
      firstEventTs: this.events[0]?.ts ?? nowIso(),
      lastEventTs: this.events[this.events.length - 1]?.ts ?? nowIso()
    };
  }

  private recordPointerLike(kind: Extract<TraceEventKind, 'click' | 'pointer_down' | 'pointer_up' | 'pointer_move'>, event: Event): void {
    if (!this.sessionId) return;
    const pointer = event as PointerEvent | MouseEvent;
    this.pushEvent(kind, {
      x: typeof pointer.clientX === 'number' ? pointer.clientX : undefined,
      y: typeof pointer.clientY === 'number' ? pointer.clientY : undefined,
      target: this.selectorOrUndefined(event.target)
    });
  }

  private recordKeyboard(kind: Extract<TraceEventKind, 'keydown' | 'keyup'>, event: KeyboardEvent): void {
    if (!this.sessionId) return;
    this.pushEvent(kind, {
      key: this.privacy.recordText ? event.key : this.maskKey(event.key),
      target: this.selectorOrUndefined(event.target)
    });
  }

  private recordInput(event: Event): void {
    if (!this.sessionId) return;
    const input = event.target as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null;
    const value = input && 'value' in input ? input.value : undefined;
    this.pushEvent('input', {
      target: this.selectorOrUndefined(event.target),
      value: this.privacy.recordInputValues ? value : undefined,
      valueLength: value?.length
    });
  }

  private maskKey(key: string): string {
    if (key.length === 1 && /[\p{L}\p{N}]/u.test(key)) {
      return '[char]';
    }
    return key;
  }

  private selectorOrUndefined(target: EventTarget | null): string | undefined {
    return this.privacy.includeSelectors ? selectorFor(target) : undefined;
  }

  private pushEvent(kind: TraceEventKind, partial: Partial<TraceEvent> = {}): void {
    if (!this.sessionId || this.startedAtMs === null) return;
    const event: TraceEvent = {
      id: createId('event'),
      kind,
      sessionId: this.sessionId,
      ts: nowIso(),
      sinceStartMs: Date.now() - this.startedAtMs,
      ...partial
    };
    this.events.push(event);
  }

  private addListener(target: EventTarget, eventName: string, handler: EventListenerOrEventListenerObject, capture = false): void {
    target.addEventListener(eventName, handler, capture);
    this.listeners.push(() => target.removeEventListener(eventName, handler, capture));
  }
}

export { eventsToCSV, summaryToCSV } from './csv.js';
export type {
  TraceCaptureOptions,
  TraceEvent,
  TraceEventKind,
  TraceOptions,
  TracePrivacyOptions,
  TraceSession,
  TraceStartMetadata,
  TraceSummary
} from './types.js';
