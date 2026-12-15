// ABOUTME: The reader's-history live feature in the browser: captures quiz answers, mastery and widget outcomes,
// ABOUTME: queues them locally, sends them when the service is reachable, and keeps the A6 service mark current.
//
// Static first (A1, A2): nothing here blocks or replaces page content. With
// the service unreachable the page is the static site, plus a local queue
// that is sent later. On a site that has no service at all (its status.json
// says so: the public static site) there is nothing to wait for: the client
// asks once, then neither asks again nor queues. Conflicts: events are immutable facts with ids made here, so a
// resend is recognised by the service (duplicates, not rows) and there is
// nothing to merge. Mastery flows both ways as a union: local mastery
// produces events; mastery the service holds and this browser lacks is
// written back into MVProgress, never removed from it.

import { serviceUrl, statusUrl, type ServiceState } from './service';

export interface HistoryEvent {
  id: string;
  kind: 'quiz-answer' | 'mastery' | 'prediction' | 'goal';
  topic: string;
  concept: string;
  item: string;
  outcome: 'correct' | 'wrong' | 'shown' | 'met' | 'mastered';
  occurred_at: string;
}

// NOTE: a new browser-storage key. Adopting this outside the prototype means
// listing it in AGENTS.md § House conventions → Storage.
const QUEUE_KEY = 'mvnb.history.queue.v1';
const POLL_MS = 3000;

type Tier = 'v1' | 'hard' | 'expert';
interface MVProgressApi {
  isMastered(id: string, tier: Tier): boolean;
  setMastered(id: string, tier: Tier, value: boolean): void;
}
declare global {
  interface Window { MVProgress?: MVProgressApi }
}

function uuid(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  // crypto.randomUUID needs a secure context; a page opened over plain http
  // on a LAN address is not one. Same v4 layout from getRandomValues.
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

function isoNow(): string {
  return new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
}

export function readQueue(): HistoryEvent[] {
  try {
    const v = JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export function clearQueue(): void {
  localStorage.removeItem(QUEUE_KEY);
}

function writeQueue(q: HistoryEvent[]): void {
  if (q.length) localStorage.setItem(QUEUE_KEY, JSON.stringify(q));
  else localStorage.removeItem(QUEUE_KEY);
}

let state: ServiceState = 'static';
let flushing = false;
// What status.json says: the web app's front answers 'connected' or
// 'unreachable'; 'absent' is the static build's own file, a site with no
// service, where an event would wait in the queue for ever.
export type ServiceStatus = 'connected' | 'unreachable' | 'absent';
let status: ServiceStatus | null = null; // null until the first answer
let poll: ReturnType<typeof setInterval> | undefined;

function setStatus(next: ServiceStatus): void {
  if (next === status) return;
  status = next;
  const nextState: ServiceState = next === 'connected' ? 'connected' : 'static';
  if (nextState !== state) {
    state = nextState;
    for (const mark of document.querySelectorAll<HTMLElement>('.mv-service-mark')) {
      mark.dataset.state = state;
      mark.textContent = state;
      mark.title = state === 'connected'
        ? 'Connected to your own service: what you do here is recorded there. Open your record.'
        : 'Static site: nothing is sent anywhere. Your record page explains more.';
    }
  }
  document.dispatchEvent(new CustomEvent('mv:service', { detail: { state, status } }));
}

export function serviceState(): ServiceState {
  return state;
}

/** What the last probe found; null before the first one answers. */
export function serviceStatus(): ServiceStatus | null {
  return status;
}

async function probe(): Promise<ServiceStatus> {
  // A file:// page has no service, and fetching a file: URL logs an error.
  if (location.protocol === 'file:') return 'absent';
  try {
    const r = await fetch(statusUrl(), { cache: 'no-store' });
    // No status file is a site without a service; any other failure may pass.
    if (!r.ok) return r.status === 404 ? 'absent' : 'unreachable';
    const body = (await r.json()) as { service?: string };
    return body.service === 'connected' || body.service === 'unreachable' ? body.service : 'absent';
  } catch {
    return 'unreachable';
  }
}

async function flush(): Promise<void> {
  if (flushing || state !== 'connected') return;
  const queue = readQueue();
  if (!queue.length) return;
  flushing = true;
  try {
    const r = await fetch(serviceUrl('events'), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ events: queue }),
    });
    if (r.ok) {
      const { accepted, duplicates } = (await r.json()) as { accepted: string[]; duplicates: string[] };
      const done = new Set([...accepted, ...duplicates]);
      // Re-read: events recorded while the request was in flight stay queued.
      writeQueue(readQueue().filter((e) => !done.has(e.id)));
      document.dispatchEvent(new CustomEvent('mv:history-synced', { detail: { sent: done.size } }));
    } else if (r.status === 422) {
      // A malformed event would block the queue forever; drop it loudly.
      console.warn('history: the service rejected queued events; dropping them', await r.text());
      writeQueue([]);
    }
  } catch {
    // The service went away mid-request: keep the queue, the next probe says so.
  } finally {
    flushing = false;
  }
}

/**
 * Writes mastery the service holds into this browser's MVProgress (union; never removes).
 * MVProgress publishes nothing (only a passed quiz does), so a restore is not recorded as new mastery.
 */
async function restoreMastery(): Promise<void> {
  const progress = window.MVProgress;
  if (!progress || state !== 'connected') return;
  try {
    const r = await fetch(serviceUrl('mastery'), { cache: 'no-store' });
    if (!r.ok) return;
    const { mastered } = (await r.json()) as { mastered: Record<string, Tier[]> };
    for (const [concept, tiers] of Object.entries(mastered)) {
      for (const tier of tiers) if (!progress.isMastered(concept, tier)) progress.setMastered(concept, tier, true);
    }
  } catch {
    // Unreachable again: the local record stands as it is.
  }
}

async function tick(): Promise<void> {
  if (status === 'absent') return;
  const before = state;
  const found = await probe();
  setStatus(found);
  if (found === 'absent') clearInterval(poll);
  if (state === 'connected') {
    await flush();
    if (before !== 'connected') await restoreMastery();
  }
}

export function record(e: Omit<HistoryEvent, 'id' | 'occurred_at'>): void {
  // Nowhere to send it, ever: keep nothing. (A queue already here is left
  // alone; this address may have been the web app before.)
  if (status === 'absent') return;
  writeQueue([...readQueue(), { ...e, id: uuid(), occurred_at: isoNow() }]);
  void flush();
}

// ---------------------------------------------------------------------------
// Capture on a topic page. The quiz and teaching runtimes and the islands all
// publish what the reader did as a bubbling `mv:outcome` event (contract:
// widgets/README.md § "Outcome events"); this records those and reads nothing
// else off the page.
// ---------------------------------------------------------------------------

interface PageConfig { topic: string; sectionConcept: Record<string, string> }

interface OutcomeDetail {
  kind: HistoryEvent['kind'];
  item: string;
  outcome: HistoryEvent['outcome'];
  /** Set by quiz outcomes; a widget's runtime does not know its concept. */
  concept?: string;
}

function conceptOf(el: Element, page: PageConfig): string | null {
  const section = el.closest('section[id]');
  return section ? page.sectionConcept[section.id] || null : null;
}

function captureOutcomes(page: PageConfig): void {
  document.addEventListener('mv:outcome', (ev) => {
    const d = (ev as CustomEvent<OutcomeDetail>).detail;
    // A widget outcome belongs to the concept of the section it sits in.
    const concept = d.concept || conceptOf(ev.target as Element, page);
    if (concept) record({ kind: d.kind, topic: page.topic, concept, item: d.item, outcome: d.outcome });
  });
}

export function start(): void {
  const cfg = document.getElementById('mv-page');
  if (cfg) {
    const page = JSON.parse(cfg.textContent || '{}') as PageConfig;
    captureOutcomes(page);
  }
  void tick();
  poll = setInterval(() => void tick(), POLL_MS);
  window.addEventListener('online', () => void tick());
  document.addEventListener('visibilitychange', () => { if (!document.hidden) void tick(); });
}
