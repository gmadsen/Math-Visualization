// ABOUTME: Drives the "Your record" page: lists the service's events in plain words, deletes one, resets all,
// ABOUTME: and shows what waits in this browser's queue; re-renders when the service comes or goes.
import { clearQueue, readQueue, serviceStatus } from './history';
import { serviceUrl } from './service';

interface EventOut {
  id: string;
  concept: string;
  occurred_at: string;
  summary: string;
}

interface ProgressApi { entries(): Array<[string, { v1: boolean }]>; clearAll(): void }

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

function when(iso: string): string {
  return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

export function mountRecord(): void {
  const { titles } = JSON.parse($('mv-record-config').textContent || '{}') as { titles: Record<string, string> };
  const titleOf = (id: string) => titles[id] || id;
  const progress = (window as unknown as { MVProgress?: ProgressApi }).MVProgress;

  function renderLocal(): void {
    const q = readQueue();
    $('mv-record-queue').textContent = q.length
      ? `${q.length} ${q.length === 1 ? 'event is' : 'events are'} waiting in this browser to be sent when the service is reachable.`
      : 'Nothing is waiting to be sent.';
    const mastered = progress ? progress.entries().filter(([, r]) => r.v1).map(([id]) => titleOf(id)) : [];
    $('mv-record-mastery').textContent = mastered.length
      ? `Mastered here: ${mastered.join(', ')}.`
      : 'No concept is marked mastered in this browser.';
  }

  async function renderService(): Promise<void> {
    const status = serviceStatus();
    const connected = status === 'connected';
    // The link gets its address only here: the static site has no service,
    // and a link to one in its markup would lead nowhere.
    const exportLink = $<HTMLAnchorElement>('mv-record-export');
    if (connected) exportLink.href = serviceUrl('export');
    exportLink.hidden = !connected;
    $('mv-record-reset').hidden = !connected;
    const table = $<HTMLTableElement>('mv-record-table');
    if (!connected) {
      // On a site with no service, and until the first answer, the page's own sentence stands.
      if (status === 'unreachable') $('mv-record-status').textContent = 'The service is not reachable, so this is the static site: nothing has been sent anywhere. What you do is kept in this browser and sent when the service returns.';
      table.hidden = true;
      $('mv-record-empty').hidden = true;
      return;
    }
    let events: EventOut[];
    try {
      const r = await fetch(serviceUrl('events'), { cache: 'no-store' });
      if (!r.ok) return;
      events = ((await r.json()) as { events: EventOut[] }).events;
    } catch {
      return;
    }
    $('mv-record-status').textContent = `Connected to your service. It holds ${events.length} ${events.length === 1 ? 'entry' : 'entries'} about you.`;
    const body = table.tBodies[0];
    body.replaceChildren(...events.map((e) => {
      const tr = document.createElement('tr');
      tr.dataset.id = e.id;
      const cells = [when(e.occurred_at), titleOf(e.concept), e.summary];
      cells.forEach((text, i) => {
        const td = document.createElement('td');
        td.textContent = text;
        if (i === 0) td.className = 'when';
        tr.appendChild(td);
      });
      const td = document.createElement('td');
      const del = document.createElement('button');
      del.type = 'button';
      del.textContent = 'Delete';
      del.setAttribute('aria-label', `Delete: ${e.summary}`);
      del.addEventListener('click', async () => {
        const r = await fetch(serviceUrl(`events/${encodeURIComponent(e.id)}`), { method: 'DELETE' });
        if (r.ok || r.status === 404) await renderService();
      });
      td.appendChild(del);
      tr.appendChild(td);
      return tr;
    }));
    table.hidden = events.length === 0;
    $('mv-record-empty').hidden = events.length !== 0;
  }

  $('mv-record-reset').addEventListener('click', async () => {
    if (!confirm('Delete everything the service holds about you, and the mastery kept in this browser? This cannot be undone; download your record first if you want a copy.')) return;
    const r = await fetch(serviceUrl('events'), { method: 'DELETE' });
    if (!r.ok) return;
    progress?.clearAll();
    clearQueue();
    await renderService();
    renderLocal();
  });

  const refresh = () => { renderLocal(); void renderService(); };
  document.addEventListener('mv:service', refresh);
  document.addEventListener('mv:history-synced', refresh);
  refresh();
}
