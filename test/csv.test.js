import test from 'node:test';
import assert from 'node:assert/strict';

import { eventsToCSV } from '../dist/csv.js';

test('eventsToCSV serializes a simple event list', () => {
  const csv = eventsToCSV([
    {
      id: 'e1',
      kind: 'click',
      sessionId: 's1',
      ts: '2026-03-31T00:00:00.000Z',
      sinceStartMs: 42,
      x: 12,
      y: 34,
      target: 'button#start'
    }
  ]);

  assert.match(csv, /click/);
  assert.match(csv, /button#start/);
  assert.match(csv, /sinceStartMs/);
});
