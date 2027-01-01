// localStorage-backed mastery tracker.
//
// Each concept has THREE mastery tiers:
//   v1      — the base quiz bank (`questions` array). This is the baseline
//             required to count a concept as "mastered" for progression.
//   hard    — an optional harder tier (`hard` array) layered on top. Only
//             unlocks after v1 is mastered.
//   expert  — an optional third tier (`expert` array) layered on top of
//             `hard`. Only unlocks after hard is mastered.
//
// Tier implication rule (all enforced on write):
//   expert = true  ⇒ hard = true ⇒ v1 = true
//   v1     = false ⇒ hard = false and expert = false
//   hard   = false ⇒ expert = false
//
// A concept is in one of three states derived from v1 mastery + prereqs:
//   "mastered" — v1 is set (set().v1 = true)
//   "ready"    — not v1-mastered, but every prereq's v1 is mastered
//   "locked"   — at least one prereq's v1 is not mastered
// Root concepts (no prereqs) are "ready" by default.
//
// Hard/expert mastery do not affect locked/ready/mastered — they're purely
// visual "extra rings" on pathway.html and gate nothing downstream.

(function(global){
  const KEY = 'mvnb.progress.v1';

  function load(){
    try { return JSON.parse(localStorage.getItem(KEY) || '{}'); }
    catch(_) { return {}; }
  }
  function save(s){ localStorage.setItem(KEY, JSON.stringify(s)); }

  // Coerce any stored value (legacy boolean-ish, {at} object from the old
  // schema, the two-tier {v1, hard} object, or the three-tier {v1, hard,
  // expert} object) into the canonical three-tier shape.
  // Old schema examples:
  //   true                                  -> {v1:true,  hard:false, expert:false}
  //   { at: 1234567 }                       -> {v1:true,  hard:false, expert:false}
  //   { v1:true, hard:true }                -> {v1:true,  hard:true,  expert:false}
  //   undefined / null                      -> {v1:false, hard:false, expert:false}
  // New schema:
  //   { v1:bool, hard:bool, expert:bool }   -> unchanged
  function coerce(raw){
    if(raw == null || raw === false) return { v1:false, hard:false, expert:false };
    if(raw === true)                 return { v1:true,  hard:false, expert:false };
    if(typeof raw === 'object'){
      if('v1' in raw || 'hard' in raw || 'expert' in raw){
        return {
          v1:     !!raw.v1,
          hard:   !!raw.hard,
          expert: !!raw.expert
        };
      }
      // legacy {at: timestamp} form — presence meant mastered.
      return { v1:true, hard:false, expert:false };
    }
    return { v1:false, hard:false, expert:false };
  }

  function getRecord(id){
    return coerce(load()[id]);
  }

  // recordOf(id) -> { v1, hard, expert, at } or null when no record exists.
  // Reads through the same coerce() compatibility path as isMastered, plus
  // surfaces the raw `at` timestamp consumers like the home-page "Continue
  // where you left off" picker want for ordering. Returns null on absent
  // ids so callers can distinguish "no record" from "record with at=0".
  function recordOf(id){
    const all = load();
    if (!Object.prototype.hasOwnProperty.call(all, id)) return null;
    const raw = all[id];
    const tiers = coerce(raw);
    let at = 0;
    if (raw && typeof raw === 'object' && typeof raw.at === 'number') at = raw.at;
    return { v1: tiers.v1, hard: tiers.hard, expert: tiers.expert, at };
  }

  // entries() -> [[id, recordOf(id)], …] for every id in the store. Lets
  // callers iterate without re-parsing localStorage or walking inherited
  // properties (load() already returns Object.create-rooted-or-equivalent
  // own-property bag of records, but the helper keeps the surface explicit).
  function entries(){
    const all = load();
    const out = [];
    const keys = Object.keys(all);
    for (let i = 0; i < keys.length; i++) {
      const id = keys[i];
      const rec = recordOf(id);
      if (rec) out.push([id, rec]);
    }
    return out;
  }

  // masteredSet(tier='v1') -> a Set of every concept id mastered at that tier,
  // built from ONE localStorage parse. Meta pages (search, tours, history
  // lineage, who's-who, open-problems, tags) render hundreds-to-thousands of
  // concept rows per view and previously each hand-rolled this snapshot to
  // avoid isMastered()'s parse-per-call cost (a measured ~8s worst case — see
  // PR #515). This is the canonical single implementation: one coerce() per
  // stored id, membership tests in the caller. Re-call it per render (or per
  // interaction) for freshness — it's one parse, cheap.
  function masteredSet(tier){
    const t = tier || 'v1';
    const all = load();
    const set = new Set();
    for(const id of Object.keys(all)){
      if(coerce(all[id])[t]) set.add(id);
    }
    return set;
  }

  // isMastered(id)             -> v1 mastery (back-compat)
  // isMastered(id, 'v1')       -> v1 mastery
  // isMastered(id, 'hard')     -> hard mastery
  // isMastered(id, 'expert')   -> expert mastery
  function isMastered(id, tier){
    const r = getRecord(id);
    if(tier === 'hard')   return r.hard;
    if(tier === 'expert') return r.expert;
    return r.v1;
  }

  // setMastered(id, value)                -> legacy: sets v1 tier
  // setMastered(id, tier, value)          -> sets the named tier
  // Enforces tier implication rules documented at the top of this file.
  // Returns undo(): it puts back exactly what this id held before (every tier
  // and the time, or no record) and returns true; or, if the record has
  // changed since, in this tab or another, leaves it alone and returns false.
  function setMastered(id, tierOrValue, maybeValue){
    let tier, value;
    if(arguments.length >= 3){
      tier = tierOrValue;
      value = maybeValue;
    } else {
      tier = 'v1';
      value = tierOrValue;
    }
    if(tier !== 'v1' && tier !== 'hard' && tier !== 'expert'){
      throw new Error(`MVProgress.setMastered: unknown tier "${tier}"`);
    }
    const s = load();
    const before = JSON.stringify(s[id]);   // undefined when there is no record
    const cur = coerce(s[id]);
    if(tier === 'v1'){
      cur.v1 = !!value;
      if(!cur.v1){ cur.hard = false; cur.expert = false; }
    } else if(tier === 'hard'){
      cur.hard = !!value;
      if(cur.hard) cur.v1 = true;        // hard implies v1
      if(!cur.hard) cur.expert = false;  // expert cannot outlive hard
    } else {
      cur.expert = !!value;
      if(cur.expert){ cur.hard = true; cur.v1 = true; }  // expert implies hard implies v1
    }
    if(!cur.v1 && !cur.hard && !cur.expert){
      delete s[id];
    } else {
      s[id] = { v1: cur.v1, hard: cur.hard, expert: cur.expert, at: Date.now() };
    }
    const after = JSON.stringify(s[id]);
    save(s);
    return function undo(){
      const now = load();
      if(JSON.stringify(now[id]) !== after) return false;
      if(before === undefined) delete now[id];
      else now[id] = JSON.parse(before);
      save(now);
      return true;
    };
  }

  function clearAll(){ localStorage.removeItem(KEY); }

  // stateOf(id, concepts) returns an object:
  //   { state: 'locked'|'ready'|'mastered', v1: bool, hard: bool, expert: bool }
  // `state` is gated only by v1 (as before). concepts: Map<id, {prereqs:[...]}>
  function stateOf(id, concepts){
    const r = getRecord(id);
    let state;
    if(r.v1){
      state = 'mastered';
    } else {
      const node = concepts && concepts.get ? concepts.get(id) : null;
      if(!node){
        state = 'locked';
      } else if(node.prereqs.length === 0){
        state = 'ready';
      } else {
        state = 'ready';
        for(const p of node.prereqs){
          if(!isMastered(p, 'v1')){ state = 'locked'; break; }
        }
      }
    }
    return { state, v1: r.v1, hard: r.hard, expert: r.expert };
  }

  // migrateKeys(aliasMap) -> Array<[fromId, toId]>
  // Migrates renamed concept progress keys in mvnb.progress.v1 according to a
  // legacy-id -> canonical-id map (concepts/migrations.json). Follows multi-hop
  // chains safely (skipping cycles), merges mastery tiers via logical OR while
  // enforcing expert => hard => v1, preserves the newest timestamp, and writes
  // back to localStorage only when at least one stored key changes. Idempotent.
  function migrateKeys(aliasMap){
    if(!aliasMap || typeof aliasMap !== 'object') return [];
    const resolveTarget = (start) => {
      let cur = start;
      const seen = new Set([cur]);
      while(Object.prototype.hasOwnProperty.call(aliasMap, cur)){
        const next = aliasMap[cur];
        if(typeof next !== 'string' || !next || next === cur) break;
        if(seen.has(next)) return null; // cycle: refuse to lose data
        seen.add(next);
        cur = next;
      }
      return cur === start ? null : cur;
    };
    const s = load();
    const moved = [];
    for(const oldId of Object.keys(s)){
      if(!Object.prototype.hasOwnProperty.call(aliasMap, oldId)) continue;
      const targetId = resolveTarget(oldId);
      if(!targetId) continue;
      const oldRaw = s[oldId];
      const curRaw = s[targetId];
      const oldT = coerce(oldRaw);
      const curT = coerce(curRaw);
      const expert = oldT.expert || curT.expert;
      const hard   = oldT.hard   || curT.hard   || expert;
      const v1     = oldT.v1     || curT.v1     || hard;
      const oldAt  = (oldRaw && typeof oldRaw === 'object' && typeof oldRaw.at === 'number') ? oldRaw.at : 0;
      const curAt  = (curRaw && typeof curRaw === 'object' && typeof curRaw.at === 'number') ? curRaw.at : 0;
      delete s[oldId];
      if(v1 || hard || expert){
        const at = Math.max(oldAt, curAt) || Date.now();
        s[targetId] = { v1, hard, expert, at };
      }
      moved.push([oldId, targetId]);
    }
    if(moved.length) save(s);
    return moved;
  }

  // resolveFragmentMigration(fragmentMap, page, hash) -> { page, hash } | null
  // Follows legacy fragment aliases ("page.html#old" -> "#new" or "other.html#new")
  // with cycle protection.
  function resolveFragmentMigration(fragmentMap, page, hash){
    if(!fragmentMap || typeof fragmentMap !== 'object' || !page || !hash) return null;
    const cleanPage = String(page).replace(/^\.\//, '');
    const split = (spec, fallbackPage) => {
      const i = String(spec).indexOf('#');
      if(i === -1) return null;
      const p = String(spec).slice(0, i).replace(/^\.\//, '') || fallbackPage;
      const h = String(spec).slice(i + 1);
      return (p && h) ? { page: p, hash: h, key: p + '#' + h } : null;
    };
    const startKey = cleanPage + '#' + hash;
    if(!Object.prototype.hasOwnProperty.call(fragmentMap, startKey)) return null;
    let cur = { page: cleanPage, hash, key: startKey };
    const seen = new Set([startKey]);
    while(Object.prototype.hasOwnProperty.call(fragmentMap, cur.key)){
      const next = split(fragmentMap[cur.key], cur.page);
      if(!next || next.key === cur.key || seen.has(next.key)) return null;
      seen.add(next.key);
      cur = next;
    }
    return cur.key === startKey ? null : { page: cur.page, hash: cur.hash };
  }

  // applyMigrations(migrations) -> { concepts: Array<[string,string]>, fragment: {page,hash} | null }
  // Applies concept progress key migrations and resolves a legacy location.hash
  // if the current document has no matching element id.
  function applyMigrations(migrations){
    const out = { concepts: [], fragment: null };
    if(!migrations || typeof migrations !== 'object') return out;
    if(migrations.concepts) out.concepts = migrateKeys(migrations.concepts);
    if(migrations.fragments && typeof document !== 'undefined' && typeof location !== 'undefined' && location.hash){
      let rawHash = location.hash.slice(1);
      try { rawHash = decodeURIComponent(rawHash); } catch(_) {}
      if(rawHash && !document.getElementById(rawHash)){
        const rootAttr = (document.documentElement && document.documentElement.getAttribute('data-root')) || './';
        const parts = (location.pathname || '').split('/').filter(Boolean);
        const page = rootAttr === '../' && parts.length >= 2
          ? parts.slice(-2).join('/')
          : (parts[parts.length - 1] || 'index.html');
        const target = resolveFragmentMigration(migrations.fragments, page, rawHash);
        if(target){
          out.fragment = target;
          if(target.page === page){
            const el = document.getElementById(target.hash);
            if(typeof history !== 'undefined' && history.replaceState){
              history.replaceState(null, '', '#' + encodeURIComponent(target.hash));
            }
            if(el && typeof el.scrollIntoView === 'function') el.scrollIntoView();
          } else if(typeof location.replace === 'function'){
            location.replace(rootAttr + target.page + (location.search || '') + '#' + encodeURIComponent(target.hash));
          }
        }
      }
    }
    return out;
  }

  if(typeof document !== 'undefined'){
    const applyForCurrentConcepts = (concepts, runFragmentNow) => {
      const m = concepts && concepts.migrations;
      if(!m || typeof m !== 'object') return;
      if(m.concepts) migrateKeys(m.concepts);
      if(runFragmentNow && m.fragments) applyMigrations({ fragments: m.fragments });
    };
    const autoMigrate = () => applyForCurrentConcepts(global.__MVConcepts, true);

    // Hook window.__MVConcepts assignment so migrations run immediately when
    // concepts/bundle.js or concepts/pages/*.js executes — whether loaded
    // synchronously, via <script defer> during readyState === 'interactive'
    // (e.g. topics.html), or injected dynamically after load (e.g. index.html).
    let conceptsValue = global.__MVConcepts;
    try {
      const desc = Object.getOwnPropertyDescriptor(global, '__MVConcepts');
      if(!desc || desc.configurable){
        Object.defineProperty(global, '__MVConcepts', {
          configurable: true,
          enumerable: true,
          get(){ return conceptsValue; },
          set(v){
            conceptsValue = v;
            applyForCurrentConcepts(v, document.readyState !== 'loading');
          },
        });
      }
    } catch(_) {
      // Non-configurable global in a restricted host; DOMContentLoaded/hashchange still run.
    }

    if(conceptsValue && conceptsValue.migrations){
      applyForCurrentConcepts(conceptsValue, document.readyState !== 'loading');
    }
    if(document.readyState !== 'complete'){
      document.addEventListener('DOMContentLoaded', autoMigrate, { once: true });
    }
    if(typeof global.addEventListener === 'function'){
      global.addEventListener('hashchange', autoMigrate);
    }
  }

  global.MVProgress = { load, save, isMastered, setMastered, clearAll, stateOf, recordOf, entries, masteredSet, migrateKeys, resolveFragmentMigration, applyMigrations };
})(window);
