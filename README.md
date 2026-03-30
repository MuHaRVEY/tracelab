# TraceLab

**Zero-dependency browser interaction tracing for UX research, AI dataset collection, and rapid prototypes.**

TraceLab records the signals that are usually painful to wire up by hand:

- clicks, pointer down/up, and sampled pointer movement
- keydown / keyup with privacy-first masking by default
- input length without storing raw text unless you explicitly enable it
- focus, blur, scroll, resize, visibility changes
- custom task markers such as `prompt_shown`, `success`, `retry`, `trial_end`
- one-click JSON and CSV export

It is designed for people who want to build small experiments fast:

- HCI and UX studies
- pronunciation / reaction / motor task prototypes
- browser-based labeling tools
- educational demos
- in-product behavioral analytics for prototypes

---

## Why this exists

A lot of prototypes need interaction traces, but the setup is usually scattered across analytics SDKs, hand-written listeners, CSV glue code, and privacy mistakes.

TraceLab keeps the core simple:

- **dependency-free core**
- **TypeScript-first API**
- **privacy-safe defaults**
- **portable output** for model training or quick inspection

---

## Quick start

```bash
npm install
npm run build
npm run demo
```

Then open the local demo URL printed in the terminal.

---

## Minimal example

```ts
import { TraceLab } from 'tracelab';

const lab = new TraceLab({
  project: 'Pronunciation Pilot',
  privacy: {
    recordText: false,
    recordInputValues: false,
    includeSelectors: true
  }
});

lab.start({
  task: 'shadowing-round-1',
  labels: ['pilot', 'desktop']
});

lab.attach(document);

lab.mark('prompt_shown', { promptId: 'sentence-01' });

// later...
const session = lab.stop();
console.log(session.summary);
console.log(lab.eventsToCSV());
```

---

## What gets recorded

### Built-in DOM events

- `click`
- `pointer_down`
- `pointer_up`
- `pointer_move` (sampled)
- `scroll` (sampled)
- `keydown`
- `keyup`
- `input`
- `focus`
- `blur`
- `visibility`
- `resize`

### Custom events

```ts
lab.mark('success', { score: 0.92, trial: 3 });
lab.mark('retry', { retryCount: 2 });
```

This is useful when you want to align interaction traces with task logic.

---

## Privacy defaults

TraceLab is intentionally conservative.

By default it:

- masks character keys as `[char]`
- does **not** store raw input values
- stores only input length for text fields

You can opt in when you really need the data:

```ts
const lab = new TraceLab({
  privacy: {
    recordText: true,
    recordInputValues: true
  }
});
```

---

## Example output shape

```json
{
  "id": "event_mf...",
  "kind": "click",
  "sessionId": "session_mf...",
  "ts": "2026-03-31T00:00:00.000Z",
  "sinceStartMs": 418,
  "x": 412,
  "y": 338,
  "target": "button#start"
}
```

---

## Demo ideas

You can build all of these on top of the same core:

1. **Pronunciation task**
   - mark `prompt_shown`, `recording_started`, `success`, `retry`
2. **Reaction-time task**
   - record click latency and misclick patterns
3. **Motor control task**
   - analyze pointer path smoothness and target acquisition time
4. **Typing study**
   - collect timing and correction behavior without storing text

---

## API

### `new TraceLab(options?)`

Create a recorder.

#### Options

```ts
{
  project?: string;
  privacy?: {
    recordText?: boolean;         // default false
    recordInputValues?: boolean;  // default false
    includeSelectors?: boolean;   // default true
  };
  capture?: {
    pointerMoveSampleMs?: number; // default 120
    scrollSampleMs?: number;      // default 150
  };
}
```

### `start(metadata?)`

Starts a new session and returns the session id.

### `attach(target?)`

Attaches listeners in the browser. Usually `document`.

### `mark(name, meta?)`

Adds a custom event.

### `stop()`

Stops the session and returns a `TraceSession` object with summary + events.

### `eventsToCSV()`

Exports the current event log as CSV.

### `sessionToCSV(session)`

Exports the session summary as CSV.

### `download(content, filename, mimeType?)`

Convenience helper for browser downloads.

---

## Local demo

```bash
npm run demo
```

The demo page includes:

- a task form
- a text area with privacy-safe logging
- a pointer sandbox
- custom marker buttons
- live event timeline
- JSON / CSV export buttons

---

## Project structure

```text
tracelab/
├─ src/
│  ├─ index.ts
│  ├─ csv.ts
│  ├─ types.ts
│  └─ utils.ts
├─ examples/
│  ├─ demo.html
│  └─ demo.mjs
├─ scripts/
│  └─ dev-server.mjs
├─ test/
│  └─ csv.test.js
└─ .github/workflows/ci.yml
```

---

## Good next steps

- React hook package: `@tracelab/react`
- replay viewer component
- upload adapters for Supabase / Firebase / S3
- microphone envelope plugin
- session stitching across multiple pages
- benchmark datasets built with TraceLab

---

## License

MIT
