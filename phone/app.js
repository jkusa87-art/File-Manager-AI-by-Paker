/* Menedżer plików by Paker – telefon. Lista folderów, zaznaczanie przytrzymaniem, kopiowanie i przenoszenie, kosz, ZIP. */
'use strict';
(() => {
  const { T, lang, NAMES } = window.FM_I18N, N = window.AndroidFiles, $ = s => document.querySelector(s);
  const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; if (tag === 'button') e.type = 'button'; e.append(...kids.filter(k => k != null)); return e; };
  const P = {
    home: 'M3 11l9-8 9 8M5 9.5V21h5v-6h4v6h5V9.5', find: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20.5 20.5 16 16', more: 'M5 12h.01M12 12h.01M19 12h.01', x: 'M6 6l12 12M18 6 6 18',
    dir: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z', file: 'M6 3h8l5 5v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM14 3v5h5', pic: 'M4 5h16v14H4zM8.5 10.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM4 17l5-5 4 4 3-3 4 4',
    video: 'M3 6h13v12H3zM16 10l5-3v10l-5-3', music: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z', zip: 'M4 4h16v16H4zM12 4v2M12 8v2M12 12v2M10.5 16h3v2.5h-3z', app: 'M7 9h10v8H7zM9 9a3 3 0 0 1 6 0M4.5 10v5M19.5 10v5M9.5 17v3M14.5 17v3', text: 'M6 3h12v18H6zM9 8h6M9 12h6M9 16h4',
    phone: 'M7 2.5h10v19H7zM11 18.5h2', card: 'M6 3h9l4 4v14H6zM9.5 6v3M12.5 6v3', down: 'M12 4v11M7 11l5 5 5-5M4 20h16', cam: 'M3 8h4l2-3h6l2 3h4v11H3zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z', bin: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5',
    copy: 'M9 9h11v11H9zM5 15H4V4h11v1', move: 'M4 12h13M12 7l5 5-5 5M20 5v14', name: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4', share: 'M7 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM21 5.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM21 18.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM6.8 10.8l9.4-4.2M6.8 13.2l9.4 4.2', back: 'M9 7 4 12l5 5M4 12h11a5 5 0 0 1 0 10h-2', check: 'M5 12.5l4.5 4.5L19 7.5', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', plus: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM12 10v6M9 13h6', all: 'M4 4h16v16H4zM8 12.5l3 3 5.5-6', sort: 'M7 5v14M4 16l3 3 3-3M13 6h7M13 11h5M13 16h3', open: 'M14 4h6v6M20 4l-9 9M18 13v7H4V6h7', two: 'M4 4h16v7H4zM4 14h16v6H4z', cloud: 'M7 19a4.5 4.5 0 0 1-.6-8.96 6 6 0 0 1 11.5-1.1A5 5 0 0 1 17.5 19z', cloudadd: 'M7 19a4.5 4.5 0 0 1-.6-8.96 6 6 0 0 1 11.5-1.1A5 5 0 0 1 17.5 19zM12 10.5v5M9.500 13h5', up: 'M12 19V6M6 11l6-6 6 6',
  };
  const ico = (n, s = 24) => { const v = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); for (const [k, x] of [['viewBox', '0 0 24 24'], ['width', s], ['height', s], ['fill', 'none'], ['stroke', 'currentColor'], ['stroke-width', n === 'more' ? 3 : 1.8], ['stroke-linecap', 'round'], ['stroke-linejoin', 'round'], ['aria-hidden', 'true']]) v.setAttribute(k, x); p.setAttribute('d', P[n]); v.append(p); return v; };
  const TYPES = [['pic', /\.(jpe?g|png|webp|gif|bmp|heic|heif|svg)$/i], ['video', /\.(mp4|mkv|webm|3gp|mov|avi)$/i], ['music', /\.(mp3|m4a|flac|ogg|opus|wav|aac|wma)$/i], ['zip', /\.(zip|rar|7z|tar|gz|jar)$/i], ['app', /\.(apk|apks|xapk)$/i], ['text', /\.(pdf|docx?|odt|txt|md|epub|xlsx?|pptx?|csv|rtf)$/i]];
  const kind = e => e.d ? 'dir' : (TYPES.find(t => t[1].test(e.n)) || ['file'])[0];

  /* ---------- rozmowa z telefonem ---------- */
  const wait = new Map(); let seq = 0;
  window.fileReply = (id, ok, v) => { const p = wait.get(id); if (p) { wait.delete(id); ok ? p[0](v) : p[1](new Error(v)); } };
  const api = (m, ...a) => new Promise((ok, no) => { const id = String(++seq); wait.set(id, [ok, no]); N.request(id, m, JSON.stringify(a)); });
  const ERR = { access: 'Android nie pozwala tu zajrzeć albo nic tu zmienić.', space: 'Za mało miejsca na dysku.', exists: 'Taka nazwa już istnieje.', name: 'Ta nazwa ma niedozwolone znaki.', into: 'Nie można włożyć folderu do niego samego.', archive: 'Nie udało się otworzyć archiwum.', noapp: 'Żaden program w telefonie nie otwiera takich plików.', stopped: 'Zatrzymano.', login: 'Nie udało się zalogować. Sprawdź nazwę i hasło.', net: 'Brak połączenia z serwerem.', address: 'Pod tym adresem nie ma chmury WebDAV.', cloudno: 'Chmura nie pozwala tu nic zmienić. Wejdź do jednego z folderów.' };
  const say = t => { const b = $('#toast'); b.textContent = t; b.hidden = false; clearTimeout(say.t); say.t = setTimeout(() => { b.hidden = true; }, 3200); };
  const fail = e => say(T(ERR[e.message] || 'Nie udało się wykonać tej operacji.'));
  const mem = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('fm-' + k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('fm-' + k, JSON.stringify(v)); } catch { /* bez pamięci */ } } };
  const size = b => { const u = ['B', 'KB', 'MB', 'GB', 'TB']; let i = 0; while (b >= 1000 && i < 4) { b /= 1000; i++; } return new Intl.NumberFormat(lang, { maximumFractionDigits: b < 10 && i ? 1 : 0 }).format(b) + ' ' + u[i]; };
  const day = new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short', year: 'numeric' }), hour = new Intl.DateTimeFormat(lang, { hour: '2-digit', minute: '2-digit' });
  const when = t => (new Date(t).toDateString() === new Date().toDateString() ? hour : day).format(t);

  /* ---------- stan ---------- */
  /* Dwa okna: każde ma swój folder, zaznaczenie i szukanie. A to okno, w którym się teraz pracuje. */
  const panes = [...document.querySelectorAll('.pane')].map(box => ({ box, view: box.querySelector('.view'), head: box.querySelector('.ph'), where: null, items: [], shown: [], sel: new Set(), found: null, q: null, turn: 0, scrolls: new Map(), feed: null, used: false }));
  let A = panes[0], dual = mem.get('dual', false), places = [], clip = null, sort = mem.get('sort', 'n'), hidden = mem.get('hidden', false), busy = false;
  const other = () => panes[A === panes[0] ? 1 : 0];
  const PLACE = { phone: ['phone', 'Pamięć telefonu'], card: ['card', 'Karta pamięci'], download: ['down', 'Pobrane'], camera: ['cam', 'Aparat'], pictures: ['pic', 'Obrazy'], movies: ['video', 'Filmy'], music: ['music', 'Muzyka'], documents: ['text', 'Dokumenty'], cloud: ['cloud', 'Chmura'] };
  const inCloud = p => typeof p === 'string' && p.startsWith('chmura:/');
  const pname = p => p.kind === 'cloud' ? p.name : T(PLACE[p.kind][1]) + (p.name ? ' ' + p.name : ''), BIN = ':kosz', CLOUD = ':chmury';
  let held = false; // wiersz zaznaczony przytrzymaniem: puszczenie palca nie może go odznaczyć (po zaznaczeniu wiersze są już nowe)
  const pathOf = (e, s = A) => e.p || s.where + '/' + e.n, picked = () => A.shown.filter(e => A.sel.has(pathOf(e)));
  const isRoot = p => places.some(x => x.path === p && (x.total != null || x.kind === 'cloud')), upper = p => p === BIN || p === CLOUD ? null : isRoot(p) ? (inCloud(p) ? CLOUD : null) : p.slice(0, p.lastIndexOf('/'));
  const label = p => { if (p === null) return N.granted() ? T('Pamięć telefonu') : ''; if (p === BIN) return T('Kosz'); if (p === CLOUD) return T('Chmury'); const r = places.find(x => x.path === p); return r ? pname(r) : p.split('/').pop(); };
  const rootOf = p => places.filter(x => /^(phone|card|cloud)$/.test(x.kind)).find(r => p === r.path || p.startsWith(r.path + '/'));

  /* ---------- ekrany ---------- */
  async function go(path, keep, s = A) {
    const my = ++s.turn; s.used = true; if (s.where !== null) s.scrolls.set(s.where, s.view.scrollTop);
    closeMenu(); if (!keep) { s.found = s.q = null; }
    let l;
    try {
      if (path === null || path === CLOUD) { places = await api('places'); l = []; } else l = path === BIN ? await api('trash') : await api('list', path);
    } catch (e) {
      if (my !== s.turn) return false;
      if (keep && path !== null) { s.found = s.q = null; return go(upper(path), true, s); } // folder zniknął, na przykład po przeniesieniu
      fail(e); return false;
    }
    if (my !== s.turn) return false;
    const same = s.where === path, from = s.where; s.where = path; s.items = l; if (!keep || !same) s.sel.clear(); render(s); s.view.scrollTop = same || keep ? s.scrolls.get(path) || 0 : 0;
    /* pilot: w nowym folderze zaznaczony jest pierwszy element, a po powrocie folder, z którego się wyszło */
    if (!same && !keep && window.PakerPilot?.active()) { const r = [...s.view.querySelectorAll('.row,.tile,.disk')], f = r.find(b => b.dataset.p && b.dataset.p === from) || r[0]; if (f) window.PakerPilot.focus(f); }
    return true;
  }
  const again = (s = A) => s.found ? search(s.q, s) : go(s.where, true, s);
  /* dotknięcie okna robi je czynnym; wiersze zostają na miejscu */
  function use(s) { if (s === A) return; closeMenu(); $('#q').blur(); A = s; bars(); }
  function setDual(on) {
    dual = on; mem.set('dual', on); const o = other(); $('main').classList.toggle('dual', on); o.box.hidden = !on; if (on && !o.used) go(null, false, o); else if (on) again(o); bars();
  }
  for (const s of panes) { s.up = el('button', '', ico('up', 18)); s.up.setAttribute('aria-label', T('W górę')); s.up.onclick = () => { if (s.where !== null) go(upper(s.where), false, s); }; s.name = el('b'); s.count = el('span'); s.head.append(s.up, s.name, s.count); }
  for (const s of panes) for (const t of ['pointerdown', 'click', 'focusin']) s.box.addEventListener(t, () => use(s), true);
  function order(l, where) {
    const c = new Intl.Collator(lang, { numeric: true, sensitivity: 'base' }), by = { n: (a, b) => c.compare(a.n, b.n), s: (a, b) => b.s - a.s || c.compare(a.n, b.n), t: (a, b) => b.t - a.t };
    return l.filter(e => hidden || where === BIN || !e.n.startsWith('.')).sort((a, b) => (where === BIN ? 0 : b.d - a.d) || by[where === BIN ? 't' : sort](a, b));
  }
  const thumbs = new Map(), eye = new IntersectionObserver(l => { for (const x of l) if (x.isIntersecting) { eye.unobserve(x.target); const b = x.target, p = b.dataset.p; (thumbs.has(p) ? Promise.resolve(thumbs.get(p)) : api('thumb', p)).then(s => { if (thumbs.size > 400) thumbs.clear(); thumbs.set(p, s); if (s && b.isConnected && !b.closest('.on')) { const i = el('img'); i.alt = ''; i.src = s; b.replaceChildren(i); } }, () => {}); } }, { rootMargin: '200px' });
  function row(e, s) {
    const where = s.where, sel = s.sel, p = pathOf(e, s), k = kind(e), on = sel.has(p), pic = el('span', 'ic', ico(on ? 'check' : k)), dots = el('span', 'dots', ico('more', 20)); dots.setAttribute('role', 'button');
    if (!on && where !== BIN && !inCloud(p) && /^(pic|video|app)$/.test(k) && !/\.svg$/i.test(e.n)) { pic.dataset.p = p; eye.observe(pic); }
    const info = where === BIN ? e.from : [e.d ? '' : size(e.s), e.t ? when(e.t) : ''].filter(Boolean).join(' · ') + (e.p && where !== BIN ? ' · ' + e.p.slice((rootOf(e.p)?.path || '').length + 1, -e.n.length - 1) : '');
    const r = el('button', 'row' + (e.d ? ' dir' : '') + (on ? ' on' : ''), pic, el('span', 'tx', el('b', '', e.n), el('small', '', info)), sel.size ? null : dots); r.dataset.p = p;
    let hold, at;
    r.onpointerdown = v => { held = false; at = [v.clientX, v.clientY]; hold = setTimeout(() => { held = true; navigator.vibrate?.(15); pick(e, s); }, 450); };
    r.onpointermove = v => { if (at && Math.hypot(v.clientX - at[0], v.clientY - at[1]) > 10) clearTimeout(hold); };
    r.onpointerup = r.onpointercancel = r.onpointerleave = () => clearTimeout(hold); r.oncontextmenu = v => v.preventDefault();
    r.onclick = v => { if (held) { held = false; return; } if (dots.contains(v.target)) { sel.clear(); sel.add(p); const at2 = dots.getBoundingClientRect(); paint(); fileMenu(e, at2.right, at2.bottom); return; } if (sel.size) pick(e); else open(e); };
    return r;
  }
  function render(s = A) {
    const v = s.view; v.replaceChildren(); s.feed?.disconnect(); bars();
    if (s.where === null) { home(v, s); return; } if (s.where === CLOUD) { clouds(v, s); return; }
    const l = s.shown = s.found || order(s.items, s.where);
    if (!l.length) { v.append(el('p', 'empty', T(s.found ? 'Znaleziono: {0}' : s.where === BIN ? 'Kosz jest pusty.' : 'Ten folder jest pusty.', 0))); return; }
    let i = 0; const end = el('div'), add = () => { const f = document.createDocumentFragment(); for (const stop = Math.min(l.length, i + 120); i < stop; i++) f.append(row(l[i], s)); end.before(f); if (i >= l.length) feed.disconnect(); };
    v.append(end); const feed = s.feed = new IntersectionObserver(x => { if (x[0].isIntersecting) add(); }, { root: v, rootMargin: '800px' }); add(); if (i < l.length) feed.observe(end);
  }
  const renderAll = () => { for (const s of panes) if (s === A || dual) render(s); };
  /* po zmianie zaznaczenia: te same wiersze, bez przewijania od nowa */
  function paint(s = A) { const by = new Map(s.shown.map(e => [pathOf(e, s), e])); for (const r of s.view.querySelectorAll('.row')) { const e = by.get(r.dataset.p); if (e) r.replaceWith(row(e, s)); } bars(); }
  function pick(e, s = A) { const p = pathOf(e, s); if (s.sel.has(p)) s.sel.delete(p); else s.sel.add(p); closeMenu(); paint(s); }
  function disk(p, s) { const g = el('progress'); g.max = 1; g.value = p.total ? 1 - p.free / p.total : 0; const b = el('button', 'disk', ico(PLACE[p.kind][0], 32), el('span', '', el('b', '', pname(p)), g, el('small', '', T('{0} wolne z {1}', size(p.free), size(p.total))))); b.onclick = () => go(p.path, false, s); return b; }
  function home(v, s) {
    if (!N.granted()) { if (s !== A) return; const y = el('button', 'pri', T('Zezwól')); y.onclick = () => N.access(); v.append(el('div', 'ask', ico('dir', 56), el('h2', '', T('Zezwól na dostęp do plików')), el('p', '', T('Android pokaże ustawienie. Włącz w nim ten program i wróć tutaj. Pliki zostają w telefonie, dopóki nie skopiujesz ich do chmury.')), y)); return; }
    v.append(el('div', 'disks', ...places.filter(p => p.total != null).map(p => disk(p, s))));
    const t = el('div', 'tiles'); for (const p of places.filter(q => q.total == null && q.kind !== 'cloud')) { const b = el('button', 'tile', ico(PLACE[p.kind][0], 28), el('span', '', pname(p))); b.onclick = () => go(p.path, false, s); t.append(b); }
    const c = el('button', 'tile', ico('cloud', 28), el('span', '', T('Chmury'))); c.onclick = () => go(CLOUD, false, s); t.append(c);
    const k = el('button', 'tile', ico('bin', 28), el('span', '', T('Kosz'))); k.onclick = () => go(BIN, false, s); t.append(k); v.append(t);
  }
  function side() {
    const where = A.where, s = $('#side'); s.replaceChildren(); if (!N.granted()) { s.hidden = true; return; } s.hidden = false;
    const best = places.filter(p => where && where !== BIN && (where === p.path || where.startsWith(p.path + '/'))).sort((a, b) => b.path.length - a.path.length)[0];
    for (const p of [...places.filter(q => q.kind !== 'cloud'), { kind: 'cloud', path: CLOUD, name: T('Chmury') }, { kind: 'bin' }]) { const bin = p.kind === 'bin', b = el('button', (bin ? where === BIN : p.path === CLOUD ? where === CLOUD || inCloud(where) : p === best) ? 'on' : '', ico(bin ? 'bin' : PLACE[p.kind][0]), el('span', '', bin ? T('Kosz') : pname(p))); b.onclick = () => go(bin ? BIN : p.path); s.append(b); }
  }
  function bars() {
    side(); const where = A.where, sel = A.sel, c = $('#crumbs'), n = sel.size; c.replaceChildren();
    $('#search').hidden = A.q == null; $('#bar').hidden = A.q != null; if (A.q != null && document.activeElement !== $('#q')) $('#q').value = A.q;
    for (const s of panes) { s.box.classList.toggle('now', s === A); s.up.disabled = s.where === null; s.name.textContent = label(s.where); s.count.textContent = s.sel.size || ''; s.count.hidden = !s.sel.size; }
    if (n) c.append(el('button', '', T('Zaznaczone: {0}', n)));
    else if (where === null) c.append(el('button', '', N.granted() ? T('Pamięć telefonu') : T('Zezwól na dostęp do plików')));
    else if (where === BIN || where === CLOUD) c.append(el('button', '', label(where)));
    else { const r = rootOf(where), parts = r ? where.slice(r.path.length).split('/').filter(Boolean) : []; const step = (t, p) => { const b = el('button', '', t); b.onclick = () => go(p); return b; }; if (r && inCloud(r.path)) c.append(step(T('Chmury'), CLOUD), el('i', '', '›')); if (r) c.append(step(pname(r), r.path)); parts.forEach((t, i) => c.append(el('i', '', '›'), step(t, r.path + '/' + parts.slice(0, i + 1).join('/')))); c.scrollLeft = 1e6; }
    $('#home').replaceChildren(ico(n ? 'x' : 'home')); $('#find').hidden = $('#more').hidden = where === null || where === CLOUD || !N.granted(); if (where === BIN) $('#find').hidden = true;
    $('#two').hidden = !N.granted(); const big = where === null && !dual; $('#two').classList.toggle('big', big); $('#two').replaceChildren(ico('two'), ...(big ? [T('Drugie okno')] : [])); $('#two').setAttribute('aria-pressed', dual);
    const a = $('#act'); a.replaceChildren(); a.hidden = !n; if (n) for (const [i, t, f] of actions()) { const b = el('button', '', ico(i), el('span', '', T(t))); b.onclick = f; a.append(b); }
    const free = clip && !n && !busy; $('#clip').hidden = !free; if (free) { $('#ct').textContent = clip.paths.length === 1 ? clip.paths[0].split('/').pop() : T('Elementy: {0}', clip.paths.length); $('#cp').textContent = T(clip.move ? 'Przenieś tutaj' : 'Skopiuj tutaj'); $('#cp').hidden = where === null || where === BIN || where === CLOUD; }
  }

  /* ---------- co można zrobić ---------- */
  function actions() {
    const where = A.where, l = picked(), one = l.length === 1 ? l[0] : null;
    if (where === BIN) return [['back', 'Przywróć', () => work('Przenoszenie', () => api('restore', l.map(e => e.p)))], ['bin', 'Usuń na zawsze', () => wipe(l.map(e => e.p))]];
    return [['copy', 'Kopiuj', () => cut(false)], ['move', 'Przenieś', () => cut(true)], ['bin', 'Usuń', remove], ...(l.every(e => !e.d) && !inCloud(where) ? [['share', 'Udostępnij', () => { const s = A; api('share', l.map(e => pathOf(e))).then(() => { s.sel.clear(); paint(s); }, fail); }]] : []),
      ...(one ? [['name', 'Zmień nazwę', () => rename(one)]] : []), ...(inCloud(where) ? [] : one && /\.zip$/i.test(one.n) ? [['open', 'Rozpakuj', () => work('Rozpakowywanie', () => api('unzip', pathOf(one)))]] : [['zip', 'Spakuj do ZIP', () => zip(l)]])];
  }
  /* przy dwóch oknach kopiowanie idzie od razu do drugiego okna, jak w Total Commanderze */
  async function cut(move) {
    const s = A, paths = [...s.sel], to = dual ? other().where : null;
    if (to === null || to === BIN || to === CLOUD || to === s.where) { clip = { paths, move }; s.sel.clear(); paint(s); return; }
    if (await ask(T(move ? 'Przenieść do drugiego okna?' : 'Skopiować do drugiego okna?'), (paths.length === 1 ? paths[0].split('/').pop() : T('Elementy: {0}', paths.length)) + ' → ' + label(to), null, T(move ? 'Przenieś' : 'Kopiuj'))) work(move ? 'Przenoszenie' : 'Kopiowanie', () => api('transfer', paths, to, move));
  }
  async function work(title, f) {
    if (busy) return; busy = true; const s = A; s.sel.clear(); closeMenu(); $('#jt').textContent = T(title); $('#jn').textContent = ''; $('#jp').removeAttribute('value'); const show = setTimeout(() => { $('#job').hidden = false; }, 250); bars();
    try { await f(); say(T('Gotowe')); return true; } catch (e) { fail(e); return false; } finally { busy = false; clearTimeout(show); $('#job').hidden = true; for (const x of panes) if (x === s || dual) { if (x.where !== null) await again(x); else if (x === s) bars(); } }
  }
  window.fileStep = (n, d, t) => { $('#jn').textContent = n; if (t) { $('#jp').value = d / t; $('#jn').textContent = Math.floor(d / t * 100) + '% · ' + n; } };
  function ask(title, text, value, yes) {
    const d = $('#dlg'), i = $('#di'); $('#dt').textContent = title; $('#dx').textContent = text || ''; $('#dx').hidden = !text; i.hidden = value == null; i.value = value ?? ''; $('#dn').textContent = T('Anuluj'); $('#dy').textContent = yes || T('Gotowe'); d.returnValue = 'no'; d.showModal();
    if (value != null) { i.focus(); const dot = value.lastIndexOf('.'); i.setSelectionRange(0, dot > 0 ? dot : value.length); }
    return new Promise(r => d.addEventListener('close', () => r(d.returnValue === 'ok' ? value == null ? true : i.value.trim() : null), { once: true }));
  }
  async function rename(e) { const n = await ask(T('Zmień nazwę'), '', e.n, T('Zmień nazwę')); if (n && n !== e.n) work('Zmień nazwę', () => api('rename', pathOf(e), n)); }
  async function mkdir() { const n = await ask(T('Nowy folder'), '', '', T('Gotowe')); if (n) { const s = A; api('mkdir', s.where, n).then(() => { for (const x of panes) if (x === s || dual && x.where === s.where) again(x); }, fail); }; }
  async function remove() { const l = [...A.sel]; if (await ask(T(inCloud(l[0]) ? 'Usunąć z chmury?' : 'Przenieść do Kosza?'), l.length === 1 ? l[0].split('/').pop() : T('Elementy: {0}', l.length), null, T('Usuń'))) work('Usuń', () => api('remove', l)); }
  async function wipe(l) { if (l.length && await ask(T('Usuń na zawsze'), T('Elementy: {0}', l.length) + '. ' + T('Tego nie da się cofnąć.'), null, T('Usuń na zawsze'))) work('Usuń na zawsze', () => api('erase', l)); }
  async function zip(l) { const where = A.where, paths = l.map(e => pathOf(e)), n = await ask(T('Spakuj do ZIP'), '', (l.length === 1 ? l[0].n.replace(/\.[^.]+$/, '') : where.split('/').pop()) + '.zip', T('Spakuj do ZIP')); if (n) work('Pakowanie', () => api('zip', paths, where, n)); }
  function open(e) { if (A.where === BIN) { pick(e); return; } if (e.d) go(pathOf(e)); else if (inCloud(pathOf(e))) { const s = A, p = pathOf(e); work('Pobieranie z chmury', () => api('fetch', p)).then(() => { s.sel.clear(); }); } else api('open', pathOf(e)).catch(fail); }
  async function search(q, s = A) {
    if (!q.trim()) { s.found = null; render(s); return; } s.q = q; const my = ++s.turn; s.view.replaceChildren(el('p', 'empty', T('Szukanie…')));
    try { const r = await api('search', s.where, q); if (my !== s.turn) return; s.found = r; render(s); } catch (e) { if (my === s.turn) { s.found = null; render(s); fail(e); } }
  }

  /* ---------- chmury ---------- */
  /* Dysk Google, OneDrive i Dropbox łączy darmowe konto Koofr; reszta to zwykły WebDAV. */
  const KOOFR = 'https://app.koofr.net/dav/', CLOUDS = [[T('Dysk Google'), KOOFR, 'Koofr'], ['OneDrive', KOOFR, 'Koofr'], ['Dropbox', KOOFR, 'Koofr'], ['Koofr', KOOFR, 'Koofr'], ['Nextcloud', '', 'Nextcloud'], ['pCloud (EU)', 'https://ewebdav.pcloud.com/', 'pCloud'], ['pCloud (US)', 'https://webdav.pcloud.com/', 'pCloud'], ['HiDrive', 'https://webdav.hidrive.strato.com/', 'HiDrive'], ['NAS / WebDAV', '', '']];
  /* jedna ikona „Chmury”; dopiero w środku podłączone chmury i wybór następnej */
  function clouds(v, s) {
    const have = places.filter(p => p.kind === 'cloud'), group = (t, l) => { const g = el('div', 'tiles', ...l); v.append(el('h3', 'cap', t), g); };
    if (have.length) group(T('Połączone chmury'), have.map(p => { const b = el('button', 'tile', ico('cloud', 28), el('span', '', p.name)); b.onclick = () => go(p.path, false, s); return b; }));
    group(T('Dodaj chmurę'), CLOUDS.map((c, i) => { const b = el('button', 'tile', ico('cloudadd', 28), el('span', '', c[0])); b.onclick = () => addCloud(i); return b; }));
  }
  function addCloud(start = 0) {
    const d = $('#cloud'), f = (id, t, type) => { const i = el('input'); i.id = id; i.type = type; i.autocomplete = 'off'; i.spellcheck = false; i.autocapitalize = 'off'; return el('label', '', t, i); }, pick = el('select'), help = el('p'), err = el('p', 'err'), yes = el('button', 'pri', T('Połącz')), no = el('button', '', T('Anuluj')), web = el('button', '', 'koofr.eu');
    CLOUDS.forEach((c, i) => pick.append(Object.assign(el('option', '', c[0]), { value: i }))); pick.value = String(start); const url = f('cu', T('Adres serwera'), 'url'), user = f('cn', T('E-mail albo nazwa użytkownika'), 'text'), pass = f('cw', T('Hasło aplikacji'), 'password');
    const set = () => { const c = CLOUDS[pick.value]; url.hidden = !!c[1]; url.lastChild.value = c[1]; web.hidden = c[1] !== KOOFR; help.textContent = T(c[1] === KOOFR ? 'Załóż darmowe konto Koofr i połącz w nim Dysk Google, OneDrive albo Dropbox. Potem w ustawieniach konta Koofr utwórz hasło aplikacji i wpisz je tutaj. Koofr to osobna firma, a Twoje pliki przechodzą przez jej serwery.' : 'Adres WebDAV i hasło aplikacji znajdziesz w ustawieniach swojej chmury albo dysku sieciowego.'); };
    pick.onchange = set; set(); web.onclick = () => window.PakerAndroid.openUrl('https://koofr.eu/'); no.onclick = () => d.close(); err.hidden = true;
    const form = el('form', '', el('h2', '', T('Dodaj chmurę')), el('label', '', T('Usługa'), pick), help, web, url, user, pass, err, el('div', 'btns', no, yes)); yes.type = 'submit'; form.onsubmit = async v => {
      v.preventDefault(); const c = CLOUDS[pick.value], u = url.lastChild.value.trim(); if (!u || !user.lastChild.value.trim() || !pass.lastChild.value) return; yes.disabled = true; yes.textContent = '…'; err.hidden = true;
      try { const p = await api('cloudAdd', c[2] || u.replace(/^https?:\/\//, '').split('/')[0], u, user.lastChild.value, pass.lastChild.value); d.close(); places = await api('places'); go(p); } catch (e) { err.textContent = T(ERR[e.message] || 'Nie udało się wykonać tej operacji.'); err.hidden = false; } finally { yes.disabled = false; yes.textContent = T('Połącz'); }
    };
    d.replaceChildren(form); d.showModal(); (url.hidden ? user : url).lastChild.focus();
  }
  async function forget(p) { if (await ask(T('Odłącz chmurę'), p.name, null, T('Odłącz chmurę'))) { await api('cloudForget', p.path); clip = null; for (const x of panes) if (inCloud(x.where) && (x.where + '/').startsWith(p.path + '/')) x.where = CLOUD; go(CLOUD); if (dual) again(other()); } }

  /* ---------- menu ---------- */
  const closeMenu = () => { $('#menu').hidden = true; };
  function menu(list, x, y) {
    const m = $('#menu'); m.replaceChildren(...list.map(i => { if (!i) return el('hr'); if (typeof i === 'string') return el('h4', '', i); const b = el('button', '', ico(i[0], 21), i[1]); b.onclick = () => { closeMenu(); i[2](); }; return b; })); m.hidden = false;
    const r = m.getBoundingClientRect(); m.style.left = Math.max(8, Math.min(x - r.width, innerWidth - r.width - 8)) + 'px'; m.style.top = Math.max(8, Math.min(y, innerHeight - r.height - 8)) + 'px';
  }
  const fileMenu = (e, x, y) => menu([...(A.where === BIN ? [] : [['open', T('Otwórz'), () => { A.sel.clear(); paint(); open(e); }]]), ...actions().map(([i, t, f]) => [i, T(t), f])], x, y);
  $('#more').onclick = v => {
    const r = v.currentTarget.getBoundingClientRect(), mark = s => sort === s ? 'check' : 'sort', by = s => () => { sort = s; mem.set('sort', s); renderAll(); };
    menu(A.where === BIN ? [['all', T('Zaznacz wszystko'), all], ['bin', T('Usuń na zawsze'), () => wipe(A.shown.map(e => e.p))]] : [['plus', T('Nowy folder'), mkdir], ['all', T('Zaznacz wszystko'), all], [hidden ? 'check' : 'eye', T('Ukryte pliki'), () => { hidden = !hidden; mem.set('hidden', hidden); renderAll(); }], ...(inCloud(A.where) ? [['x', T('Odłącz chmurę'), () => forget(rootOf(A.where))]] : []), null, T('Sortuj według'), [mark('n'), T('Nazwa'), by('n')], [mark('t'), T('Data'), by('t')], [mark('s'), T('Rozmiar'), by('s')]], r.right, r.bottom);
  };
  const all = () => { A.sel = new Set(A.shown.map(e => pathOf(e))); paint(); };
  addEventListener('pointerdown', e => { if (!$('#menu').hidden && !$('#menu').contains(e.target)) { closeMenu(); if (A.sel.size === 1 && !e.target.closest('#act,.row')) { A.sel.clear(); paint(); } } }, true);
  $('#home').onclick = () => { if (A.sel.size) { A.sel.clear(); paint(); } else go(null); };
  $('#two').onclick = () => setDual(!dual);
  $('#find').onclick = () => { A.q = ''; bars(); $('#q').value = ''; $('#q').focus(); };
  const endSearch = () => { N.stop(); A.q = A.found = null; A.turn++; A.sel.clear(); render(); };
  $('#qx').onclick = endSearch; $('#search').onsubmit = e => { e.preventDefault(); $('#q').blur(); search($('#q').value); };
  $('#cx').onclick = () => { clip = null; bars(); }; $('#js').onclick = () => N.stop();
  $('#cp').onclick = async () => { const c = clip; if (await work(c.move ? 'Przenoszenie' : 'Kopiowanie', () => api('transfer', c.paths, A.where, c.move)) && clip === c) { clip = null; bars(); } };
  window.pakerBack = () => {
    if ($('#cloud').open) { $('#cloud').close(); return true; } if ($('#dlg').open) { $('#dlg').close('no'); return true; } if (!$('#menu').hidden) { closeMenu(); return true; } if (A.sel.size) { A.sel.clear(); paint(); return true; } if (A.q != null) { endSearch(); return true; }
    if (A.where === null) return false; go(upper(A.where)); return true;
  };
  /* pilot telewizora: Menu (albo przytrzymane OK) otwiera menu zaznaczonego pliku */
  let touched = 0; addEventListener('pointerdown', v => { held = false; if (v.pointerType !== 'mouse') touched = Date.now(); }, true); // palec: przytrzymanie zaznacza, więc menu systemowe nic tu nie robi
  addEventListener('contextmenu', v => { if (Date.now() - touched < 3000) { v.preventDefault(); return; } const r = v.target.closest?.('.row'); if (r) { v.preventDefault(); r.querySelector('.dots')?.click(); } });
  window.pakerMenu = () => { const a = document.activeElement, r = a?.closest?.('.row'); if (r) { r.querySelector('.dots')?.click(); $('#menu button')?.focus(); } else if (!$('#more').hidden) $('#more').click(); };
  /* powrót z ustawień Androida albo z innego programu */
  let had = N.granted(); window.fileState = ok => {
    const on = panes.filter(s => s === A || dual);
    if (ok !== had) { had = ok; for (const s of on) { if (ok) go(null, false, s); else { s.where = null; s.found = s.q = null; s.sel.clear(); s.turn++; render(s); } } } else if (ok && !busy && !$('#dlg').open && !$('#cloud').open) for (const s of on) if (s.where !== null && !s.sel.size && !s.found && !inCloud(s.where)) go(s.where, true, s);
  };

  document.documentElement.lang = lang; document.title = $('#title').textContent = NAMES[lang]; $('#tag').textContent = T('zajrzy do każdego folderu');
  for (const [id, i, t] of [['find', 'find', 'Szukaj'], ['two', 'two', 'Drugie okno'], ['more', 'more', 'Więcej'], ['qx', 'x', 'Anuluj']]) { $('#' + id).append(ico(i)); $('#' + id).setAttribute('aria-label', T(t)); }
  $('#home').setAttribute('aria-label', T('Pamięć telefonu')); $('#q').placeholder = T('Szukaj'); $('#cx').textContent = T('Anuluj'); $('#js').textContent = T('Zatrzymaj');
  const dark = () => N.theme(getComputedStyle(document.documentElement).colorScheme === 'dark'); new MutationObserver(dark).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); matchMedia('(prefers-color-scheme:dark)').onchange = dark; dark();
  $('main').classList.toggle('dual', dual); panes[1].box.hidden = !dual;
  if (had) { go(null); if (dual) go(null, false, panes[1]); } else renderAll();
})();
