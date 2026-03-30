import type { TraceEvent, TraceSession } from './types.js';
import { csvEscape } from './utils.js';

const EVENT_COLUMNS: Array<keyof TraceEvent | 'meta'> = [
  'id',
  'kind',
  'name',
  'sessionId',
  'ts',
  'sinceStartMs',
  'x',
  'y',
  'dx',
  'dy',
  'scrollX',
  'scrollY',
  'width',
  'height',
  'key',
  'value',
  'valueLength',
  'target',
  'hidden',
  'meta'
];

export function eventsToCSV(events: TraceEvent[]): string {
  const header = EVENT_COLUMNS.join(',');
  const lines = events.map((event) =>
    EVENT_COLUMNS.map((column) => {
      if (column === 'meta') return csvEscape(event.meta);
      return csvEscape(event[column]);
    }).join(',')
  );
  return [header, ...lines].join('\n');
}

export function summaryToCSV(session: TraceSession): string {
  const rows = [
    ['id', session.id],
    ['project', session.project ?? ''],
    ['task', session.metadata.task ?? ''],
    ['startedAt', session.startedAt],
    ['endedAt', session.endedAt],
    ['durationMs', session.durationMs],
    ['totalEvents', session.summary.totalEvents],
    ['counts', session.summary.counts]
  ];

  return rows.map(([key, value]) => `${csvEscape(key)},${csvEscape(value)}`).join('\n');
}
