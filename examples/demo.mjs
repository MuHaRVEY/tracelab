import { TraceLab } from '../dist/index.js';

const lab = new TraceLab({
  project: 'TraceLab Demo',
  privacy: {
    recordText: false,
    recordInputValues: false,
    includeSelectors: true
  }
});

const status = document.querySelector('#status');
const eventCount = document.querySelector('#eventCount');
const sessionId = document.querySelector('#sessionId');
const timeline = document.querySelector('#timeline');
const summaryBox = document.querySelector('#summaryBox');
const summaryText = document.querySelector('#summaryText');
const taskInput = document.querySelector('#taskInput');
const labelsInput = document.querySelector('#labelsInput');

let active = false;
let lastSession = null;

function renderEvents() {
  const events = lab.getEvents().slice(-20).reverse();
  eventCount.textContent = String(lab.getEvents().length);
  timeline.innerHTML = events
    .map(
      (event) => `
      <div class="event">
        <strong>${event.kind}${event.name ? ` · ${event.name}` : ''}</strong><br />
        <small>${event.sinceStartMs} ms · ${event.target ?? 'n/a'}</small>
      </div>`
    )
    .join('');
}

function updateStatus(text) {
  status.textContent = text;
}

document.querySelector('#startBtn').addEventListener('click', () => {
  if (active) return;
  const labels = labelsInput.value.split(',').map((item) => item.trim()).filter(Boolean);
  const id = lab.start({
    task: taskInput.value || 'demo-task',
    labels,
    meta: { launchedFrom: 'demo-page' }
  });
  lab.attach(document);
  active = true;
  sessionId.textContent = id.slice(0, 10);
  summaryBox.textContent = '';
  summaryText.textContent = 'Session is running. Interact with the page.';
  updateStatus('recording');
  renderEvents();
});

document.querySelector('#stopBtn').addEventListener('click', () => {
  if (!active) return;
  lastSession = lab.stop();
  lab.detach();
  active = false;
  updateStatus('stopped');
  summaryText.textContent = 'Latest session summary';
  summaryBox.textContent = JSON.stringify(lastSession.summary, null, 2);
  renderEvents();
});

document.querySelector('#jsonBtn').addEventListener('click', () => {
  if (!lastSession && !active) return;
  if (active) {
    lab.download(lab.toJSON(2), 'tracelab-events.json');
  } else {
    lab.download(JSON.stringify(lastSession, null, 2), 'tracelab-session.json');
  }
});

document.querySelector('#csvBtn').addEventListener('click', () => {
  const content = active ? lab.eventsToCSV() : lastSession ? lab.sessionToCSV(lastSession) : '';
  if (!content) return;
  lab.download(content, active ? 'tracelab-events.csv' : 'tracelab-summary.csv', 'text/csv;charset=utf-8');
});

document.querySelector('#markPromptBtn').addEventListener('click', () => {
  if (!active) return;
  lab.mark('prompt_shown', { promptId: 'demo-1' });
  renderEvents();
});

document.querySelector('#markCorrectBtn').addEventListener('click', () => {
  if (!active) return;
  lab.mark('success', { score: 1 });
  renderEvents();
});

document.querySelector('#markRetryBtn').addEventListener('click', () => {
  if (!active) return;
  lab.mark('retry', { retryCount: 1 });
  renderEvents();
});

document.querySelector('#targetBtn').addEventListener('click', () => {
  if (!active) return;
  lab.mark('target_pressed', { mode: 'pointer-sandbox' });
  renderEvents();
});

document.querySelector('#notesBox').addEventListener('input', renderEvents);
window.addEventListener('pointermove', () => active && renderEvents());
window.addEventListener('scroll', () => active && renderEvents());
