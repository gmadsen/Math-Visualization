// ABOUTME: The reader's-history live feature in the browser: captures quiz answers, mastery and widget outcomes,
// ABOUTME: queues them locally, sends them when the service is reachable, and keeps the A6 service mark current.
//
// Static first (A1, A2): nothing here blocks or replaces page content. With
// no service the page is the static site, plus a local queue that is sent
// later. Conflicts: events are immutable facts with ids made here, so a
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

function setState(next: ServiceState): void {
  if (next === state) return;
  state = next;
  for (const mark of document.querySelectorAll<HTMLElement>('.mv-service-mark')) {
    mark.dataset.state = next;
    mark.textContent = next;
    mark.title = next === 'connected'
      ? 'Connected to your own service: what you do here is recorded there. Open your record.'
      : 'Static site: nothing is sent anywhere. Your record page explains more.';
  }
  document.dispatchEvent(new CustomEvent('mv:service', { detail: { state: next } }));
}

export function serviceState(): ServiceState {
  return state;
}

async function probe(): Promise<ServiceState> {
  // A file:// page has no service, and fetching a file: URL logs an error.
  if (location.protocol === 'file:') return 'static';
  try {
    const r = await fetch(statusUrl(), { cache: 'no-store' });
    if (!r.ok) return 'static';
    const body = (await r.json()) as { service?: string };
    return body.service === 'connected' ? 'connected' : 'static';
  } catch {
    return 'static';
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

let restoring = false;

/** Writes mastery the service holds into this browser's MVProgress (union; never removes). */
async function restoreMastery(): Promise<void> {
  const progress = window.MVProgress;
  if (!progress || state !== 'connected') return;
  try {
    const r = await fetch(serviceUrl('mastery'), { cache: 'no-store' });
    if (!r.ok) return;
    const { mastered } = (await r.json()) as { mastered: Record<string, Tier[]> };
    restoring = true;
    for (const [concept, tiers] of Object.entries(mastered)) {
      for (const tier of tiers) if (!progress.isMastered(concept, tier)) progress.setMastered(concept, tier, true);
    }
  } catch {
    // Unreachable again: the local record stands as it is.
  } finally {
    restoring = false;
  }
}

async function tick(): Promise<void> {
  const before = state;
  setState(await probe());
  if (state === 'connected') {
    await flush();
    if (before !== 'connected') await restoreMastery();
  }
}

export function record(e: Omit<HistoryEvent, 'id' | 'occurred_at'>): void {
  writeQueue([...readQueue(), { ...e, id: uuid(), occurred_at: isoNow() }]);
  void flush();
}

// ---------------------------------------------------------------------------
// Capture on a topic page. The legacy quiz and widget runtimes publish no
// events, so their outcomes are read from the DOM they already maintain.
// ---------------------------------------------------------------------------

interface PageConfig { topic: string; sectionConcept: Record<string, string> }

function conceptOf(el: Element, page: PageConfig): string | null {
  const section = el.closest('section[id]');
  return section ? page.sectionConcept[section.id] || null : null;
}

function captureQuizAnswers(page: PageConfig): void {
  // Bubble phase on document: js/quiz.js's own click handler on the button
  // has already graded and written the verdict when this runs.
  document.addEventListener('click', (ev) => {
    const btn = (ev.target as Element | null)?.closest?.('[data-role="check"]');
    const quiz = btn?.closest<HTMLElement>('.quiz[data-concept]');
    if (!btn || !quiz) return;
    const qDiv = btn.closest('.row')?.parentElement;
    const fb = qDiv?.querySelector<HTMLElement>('[data-role="fb"]');
    if (!qDiv || !fb) return;
    // quiz.js colours the verdict: green right, pink wrong, mute for "pick an option".
    const outcome = fb.style.color.includes('--green') ? 'correct' : fb.style.color.includes('--pink') ? 'wrong' : null;
    if (!outcome) return;
    const tier: Tier = qDiv.closest('[data-role="expert-qs"]') ? 'expert' : qDiv.closest('[data-role="hard-qs"]') ? 'hard' : 'v1';
    const siblings = [...(qDiv.parentElement?.children || [])].filter((c) => c.querySelector('[data-role="check"]'));
    const n = siblings.indexOf(qDiv) + 1;
    record({ kind: 'quiz-answer', topic: page.topic, concept: quiz.dataset.concept!, item: `${tier}:${n}`, outcome });
  });
}

function captureMastery(page: PageConfig): void {
  const progress = window.MVProgress;
  if (!progress) return;
  const original = progress.setMastered.bind(progress);
  // js/quiz.js calls window.MVProgress.setMastered at the moment of mastery;
  // wrapping it is the one hook it offers. Only a change is an event.
  progress.setMastered = (id: string, tierOrValue: Tier | boolean, maybe?: boolean) => {
    const tier: Tier = typeof tierOrValue === 'string' ? tierOrValue : 'v1';
    const value = typeof tierOrValue === 'string' ? !!maybe : !!tierOrValue;
    const was = progress.isMastered(id, tier);
    original(id, tier, value);
    if (value && !was && !restoring) record({ kind: 'mastery', topic: page.topic, concept: id, item: tier, outcome: 'mastered' });
  };
}

function captureLegacyWidgets(page: PageConfig): void {
  // MVTeach (js/widget-teach.js) keeps its state in data-state and classes:
  // a commit panel turns "revealed" with is-right / is-wrong / neither, and a
  // goal tab gains is-done. Islands report for themselves (mv:outcome).
  const seenGoals = new WeakSet<Element>();
  new MutationObserver((mutations) => {
    for (const m of mutations) {
      const el = m.target as HTMLElement;
      if (el.closest('[data-mv-island]')) continue;
      const widget = el.closest('.widget[id]');
      const concept = widget && conceptOf(widget, page);
      if (!widget || !concept) continue;
      if (el.classList.contains('mv-commit') && m.attributeName === 'data-state'
        && el.dataset.state === 'revealed' && m.oldValue !== 'revealed') {
        const outcome = el.classList.contains('is-right') ? 'correct' : el.classList.contains('is-wrong') ? 'wrong' : 'shown';
        record({ kind: 'prediction', topic: page.topic, concept, item: widget.id, outcome });
      } else if (el.classList.contains('mv-target-tab') && el.classList.contains('is-done') && !seenGoals.has(el)) {
        seenGoals.add(el);
        const n = [...(el.parentElement?.children || [])].indexOf(el) + 1;
        record({ kind: 'goal', topic: page.topic, concept, item: `${widget.id}#${n}`, outcome: 'met' });
      }
    }
  }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['data-state', 'class'], attributeOldValue: true });
}

function captureIslands(page: PageConfig): void {
  document.addEventListener('mv:outcome', (ev) => {
    const d = (ev as CustomEvent<{ kind: 'prediction'; item: string; outcome: HistoryEvent['outcome'] }>).detail;
    const concept = conceptOf(ev.target as Element, page);
    if (concept) record({ kind: d.kind, topic: page.topic, concept, item: d.item, outcome: d.outcome });
  });
}

export function start(): void {
  const cfg = document.getElementById('mv-page');
  if (cfg) {
    const page = JSON.parse(cfg.textContent || '{}') as PageConfig;
    captureQuizAnswers(page);
    captureMastery(page);
    captureLegacyWidgets(page);
    captureIslands(page);
  }
  void tick();
  setInterval(() => void tick(), POLL_MS);
  window.addEventListener('online', () => void tick());
  document.addEventListener('visibilitychange', () => { if (!document.hidden) void tick(); });
}
