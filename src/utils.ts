export function createId(prefix = 'tl'): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function clampMin(value: number | undefined, min: number, fallback: number): number {
  if (typeof value !== 'number' || Number.isNaN(value)) return fallback;
  return Math.max(value, min);
}

export function safeStringify(value: unknown): string {
  try {
    return JSON.stringify(value);
  } catch {
    return '"[unserializable]"';
  }
}

export function csvEscape(value: unknown): string {
  if (value === undefined || value === null) return '';
  const stringValue = typeof value === 'string' ? value : safeStringify(value);
  if (/[",\n]/.test(stringValue)) {
    return `"${stringValue.replaceAll('"', '""')}"`;
  }
  return stringValue;
}

export function throttle<T extends (...args: any[]) => void>(fn: T, waitMs: number): T {
  let lastCall = 0;
  return ((...args: Parameters<T>) => {
    const now = Date.now();
    if (now - lastCall >= waitMs) {
      lastCall = now;
      fn(...args);
    }
  }) as T;
}

export function selectorFor(element: EventTarget | null | undefined): string | undefined {
  if (!(element instanceof Element)) return undefined;
  const traceId = element.getAttribute('data-trace-id');
  if (traceId) return `[data-trace-id="${traceId}"]`;

  const tag = element.tagName.toLowerCase();
  const id = element.id ? `#${element.id}` : '';
  const className = Array.from(element.classList).slice(0, 2).join('.');
  const classes = className ? `.${className}` : '';
  return `${tag}${id}${classes}`;
}
