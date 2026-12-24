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
    copy: 'M9 9h11v11H9zM5 15H4V4h11v1', move: 'M4 12h13M12 7l5 5-5 5M20 5v14', name: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4', share: 'M7 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM21 5.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM21 18.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM6.8 10.8l9.4-4.2M6.8 13.2l9.4 4.2', back: 'M9 7 4 12l5 5M4 12h11a5 5 0 0 1 0 10h-2', check: 'M5 12.5l4.5 4.5L19 7.5', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', plus: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM12 10v6M9 13h6', all: 'M4 4h16v16H4zM8 12.5l3 3 5.5-6', sort: 'M7 5v14M4 16l3 3 3-3M13 6h7M13 11h5M13 16h3', open: 'M14 4h6v6M20 4l-9 9M18 13v7H4V6h7',
  };
  const ico = (n, s = 24) => { const v = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); for (const [k, x] of [['viewBox', '0 0 24 24'], ['width', s], ['height', s], ['fill', 'none'], ['stroke', 'currentColor'], ['stroke-width', n === 'more' ? 3 : 1.8], ['stroke-linecap', 'round'], ['stroke-linejoin', 'round'], ['aria-hidden', 'true']]) v.setAttribute(k, x); p.setAttribute('d', P[n]); v.append(p); return v; };
  const TYPES = [['pic', /\.(jpe?g|png|webp|gif|bmp|heic|heif|svg)$/i], ['video', /\.(mp4|mkv|webm|3gp|mov|avi)$/i], ['music', /\.(mp3|m4a|flac|ogg|opus|wav|aac|wma)$/i], ['zip', /\.(zip|rar|7z|tar|gz|jar)$/i], ['app', /\.(apk|apks|xapk)$/i], ['text', /\.(pdf|docx?|odt|txt|md|epub|xlsx?|pptx?|csv|rtf)$/i]];
  const kind = e => e.d ? 'dir' : (TYPES.find(t => t[1].test(e.n)) || ['file'])[0];

  /* ---------- rozmowa z telefonem ---------- */
  const wait = new Map(); let seq = 0;
  window.fileReply = (id, ok, v) => { const p = wait.get(id); if (p) { wait.delete(id); ok ? p[0](v) : p[1](new Error(v)); } };
  const api = (m, ...a) => new Promise((ok, no) => { const id = String(++seq); wait.set(id, [ok, no]); N.request(id, m, JSON.stringify(a)); });
  const ERR = { access: 'Android nie pozwala tu zajrzeć albo nic tu zmienić.', space: 'Za mało miejsca na dysku.', exists: 'Taka nazwa już istnieje.', name: 'Ta nazwa ma niedozwolone znaki.', into: 'Nie można włożyć folderu do niego samego.', archive: 'Nie udało się otworzyć archiwum.', noapp: 'Żaden program w telefonie nie otwiera takich plików.', stopped: 'Zatrzymano.' };
  const say = t => { const b = $('#toast'); b.textContent = t; b.hidden = false; clearTimeout(say.t); say.t = setTimeout(() => { b.hidden = true; }, 3200); };
  const fail = e => say(T(ERR[e.message] || 'Nie udało się wykonać tej operacji.'));
  const mem = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('fm-' + k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('fm-' + k, JSON.stringify(v)); } catch { /* bez pamięci */ } } };
  const size = b => { const u = ['B', 'KB', 'MB', 'GB', 'TB']; let i = 0; while (b >= 1000 && i < 4) { b /= 1000; i++; } return new Intl.NumberFormat(lang, { maximumFractionDigits: b < 10 && i ? 1 : 0 }).format(b) + ' ' + u[i]; };
  const day = new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short', year: 'numeric' }), hour = new Intl.DateTimeFormat(lang, { hour: '2-digit', minute: '2-digit' });
  const when = t => (new Date(t).toDateString() === new Date().toDateString() ? hour : day).format(t);

  /* ---------- stan ---------- */
  let places = [], where = null, items = [], shown = [], sel = new Set(), clip = null, sort = mem.get('sort', 'n'), hidden = mem.get('hidden', false), found = null, busy = false, turn = 0;
  const scrolls = new Map(), PLACE = { phone: ['phone', 'Pamięć telefonu'], card: ['card', 'Karta pamięci'], download: ['down', 'Pobrane'], camera: ['cam', 'Aparat'], pictures: ['pic', 'Obrazy'], movies: ['video', 'Filmy'], music: ['music', 'Muzyka'], documents: ['text', 'Dokumenty'] };
  const pname = p => T(PLACE[p.kind][1]) + (p.name ? ' ' + p.name : ''), BIN = ':kosz';
  const pathOf = e => e.p || where + '/' + e.n, picked = () => shown.filter(e => sel.has(pathOf(e)));
  const rootOf = p => places.filter(x => x.kind === 'phone' || x.kind === 'card').find(r => p === r.path || p.startsWith(r.path + '/'));

  /* ---------- ekrany ---------- */
  async function go(path, keep) {
    const my = ++turn; if (where !== null) scrolls.set(where, $('#view').scrollTop);
    closeMenu(); if (!keep) { found = null; $('#search').hidden = true; $('#bar').hidden = false; }
    try {
      if (path === null) { places = await api('places'); items = []; } else items = path === BIN ? await api('trash') : await api('list', path);
    } catch (e) { if (my === turn) fail(e); return false; }
    if (my !== turn) return false;
    const same = where === path; where = path; if (!keep || !same) sel.clear(); render(); $('#view').scrollTop = same || keep ? scrolls.get(path) || 0 : 0; return true;
  }
  const again = () => found ? search($('#q').value) : go(where, true);
  function order(l) {
    const c = new Intl.Collator(lang, { numeric: true, sensitivity: 'base' }), by = { n: (a, b) => c.compare(a.n, b.n), s: (a, b) => b.s - a.s || c.compare(a.n, b.n), t: (a, b) => b.t - a.t };
    return l.filter(e => hidden || where === BIN || !e.n.startsWith('.')).sort((a, b) => (where === BIN ? 0 : b.d - a.d) || by[where === BIN ? 't' : sort](a, b));
  }
  const thumbs = new Map(), eye = new IntersectionObserver(l => { for (const x of l) if (x.isIntersecting) { eye.unobserve(x.target); const b = x.target, p = b.dataset.p; (thumbs.has(p) ? Promise.resolve(thumbs.get(p)) : api('thumb', p)).then(s => { if (thumbs.size > 400) thumbs.clear(); thumbs.set(p, s); if (s && b.isConnected && !b.closest('.on')) { const i = el('img'); i.alt = ''; i.src = s; b.replaceChildren(i); } }, () => {}); } }, { rootMargin: '200px' });
  function row(e) {
    const p = pathOf(e), k = kind(e), on = sel.has(p), pic = el('span', 'ic', ico(on ? 'check' : k)), dots = el('span', 'dots', ico('more', 20));
    if (!on && where !== BIN && /^(pic|video|app)$/.test(k) && !/\.svg$/i.test(e.n)) { pic.dataset.p = p; eye.observe(pic); }
    const info = where === BIN ? e.from : [e.d ? '' : size(e.s), when(e.t)].filter(Boolean).join(' · ') + (e.p && where !== BIN ? ' · ' + e.p.slice((rootOf(e.p)?.path || '').length + 1, -e.n.length - 1) : '');
    const r = el('button', 'row' + (e.d ? ' dir' : '') + (on ? ' on' : ''), pic, el('span', 'tx', el('b', '', e.n), el('small', '', info)), sel.size ? null : dots); r.dataset.p = p;
    let hold, held = false, at;
    r.onpointerdown = v => { held = false; at = [v.clientX, v.clientY]; hold = setTimeout(() => { held = true; navigator.vibrate?.(15); pick(e); }, 450); };
    r.onpointermove = v => { if (at && Math.hypot(v.clientX - at[0], v.clientY - at[1]) > 10) clearTimeout(hold); };
    r.onpointerup = r.onpointercancel = r.onpointerleave = () => clearTimeout(hold); r.oncontextmenu = v => v.preventDefault();
    r.onclick = v => { if (held) { held = false; return; } if (dots.contains(v.target)) { sel = new Set([p]); const at2 = dots.getBoundingClientRect(); paint(); fileMenu(e, at2.right, at2.bottom); return; } if (sel.size) pick(e); else open(e); };
    return r;
  }
  let feed = null;
  function render() {
    const v = $('#view'); v.replaceChildren(); feed?.disconnect(); bars();
    if (where === null) { home(v); return; }
    shown = found || order(items);
    if (!shown.length) { v.append(el('p', 'empty', T(found ? 'Znaleziono: {0}' : where === BIN ? 'Kosz jest pusty.' : 'Ten folder jest pusty.', 0))); return; }
    let i = 0; const end = el('div'), add = () => { const f = document.createDocumentFragment(); for (const stop = Math.min(shown.length, i + 120); i < stop; i++) f.append(row(shown[i])); end.before(f); if (i >= shown.length) feed.disconnect(); };
    v.append(end); feed = new IntersectionObserver(l => { if (l[0].isIntersecting) add(); }, { root: v, rootMargin: '800px' }); add(); if (i < shown.length) feed.observe(end);
  }
  /* po zmianie zaznaczenia: te same wiersze, bez przewijania od nowa */
  function paint() { for (const r of document.querySelectorAll('.row')) { const e = shown.find(x => pathOf(x) === r.dataset.p); if (e) r.replaceWith(row(e)); } bars(); }
  function pick(e) { const p = pathOf(e); if (sel.has(p)) sel.delete(p); else sel.add(p); closeMenu(); paint(); }
  function disk(p) { const g = el('progress'); g.max = 1; g.value = p.total ? 1 - p.free / p.total : 0; const b = el('button', 'disk', ico(PLACE[p.kind][0], 32), el('span', '', el('b', '', pname(p)), g, el('small', '', T('{0} wolne z {1}', size(p.free), size(p.total))))); b.onclick = () => go(p.path); return b; }
  function home(v) {
    if (!N.granted()) { const y = el('button', 'pri', T('Zezwól')); y.onclick = () => N.access(); v.append(el('div', 'ask', ico('dir', 56), el('h2', '', T('Zezwól na dostęp do plików')), el('p', '', T('Android pokaże ustawienie. Włącz w nim ten program i wróć tutaj. Pliki zostają w telefonie, program nic nie wysyła.')), y)); return; }
    v.append(el('div', 'disks', ...places.filter(p => p.total != null).map(disk)));
    const t = el('div', 'tiles'); for (const p of places.filter(q => q.total == null)) { const b = el('button', 'tile', ico(PLACE[p.kind][0], 28), el('span', '', pname(p))); b.onclick = () => go(p.path); t.append(b); }
    const k = el('button', 'tile', ico('bin', 28), el('span', '', T('Kosz'))); k.onclick = () => go(BIN); t.append(k); v.append(t);
  }
  function side() {
    const s = $('#side'); s.replaceChildren(); if (!N.granted()) { s.hidden = true; return; } s.hidden = false;
    const best = places.filter(p => where && where !== BIN && (where === p.path || where.startsWith(p.path + '/'))).sort((a, b) => b.path.length - a.path.length)[0];
    for (const p of [...places, { kind: 'bin' }]) { const bin = p.kind === 'bin', b = el('button', (bin ? where === BIN : p === best) ? 'on' : '', ico(bin ? 'bin' : PLACE[p.kind][0]), el('span', '', bin ? T('Kosz') : pname(p))); b.onclick = () => go(bin ? BIN : p.path); s.append(b); }
  }
  function bars() {
    side(); const c = $('#crumbs'), n = sel.size; c.replaceChildren();
    if (n) c.append(el('button', '', T('Zaznaczone: {0}', n)));
    else if (where === null) c.append(el('button', '', N.granted() ? T('Pamięć telefonu') : T('Zezwól na dostęp do plików')));
    else if (where === BIN) c.append(el('button', '', T('Kosz')));
    else { const r = rootOf(where), parts = r ? where.slice(r.path.length).split('/').filter(Boolean) : []; const step = (t, p) => { const b = el('button', '', t); b.onclick = () => go(p); return b; }; if (r) c.append(step(pname(r), r.path)); parts.forEach((t, i) => c.append(el('i', '', '›'), step(t, r.path + '/' + parts.slice(0, i + 1).join('/')))); c.scrollLeft = 1e6; }
    $('#home').replaceChildren(ico(n ? 'x' : 'home')); $('#find').hidden = $('#more').hidden = where === null || !N.granted(); if (where === BIN) $('#find').hidden = true;
    const a = $('#act'); a.replaceChildren(); a.hidden = !n; if (n) for (const [i, t, f] of actions()) { const b = el('button', '', ico(i), el('span', '', T(t))); b.onclick = f; a.append(b); }
    const free = clip && !n && !busy; $('#clip').hidden = !free; if (free) { $('#ct').textContent = clip.paths.length === 1 ? clip.paths[0].split('/').pop() : T('Elementy: {0}', clip.paths.length); $('#cp').textContent = T(clip.move ? 'Przenieś tutaj' : 'Skopiuj tutaj'); $('#cp').hidden = where === null || where === BIN; }
  }

  /* ---------- co można zrobić ---------- */
  function actions() {
    const l = picked(), one = l.length === 1 ? l[0] : null;
    if (where === BIN) return [['back', 'Przywróć', () => work('Przenoszenie', () => api('restore', l.map(e => e.p)))], ['bin', 'Usuń na zawsze', () => wipe(l.map(e => e.p))]];
    return [['copy', 'Kopiuj', () => cut(false)], ['move', 'Przenieś', () => cut(true)], ['bin', 'Usuń', remove], ...(l.every(e => !e.d) ? [['share', 'Udostępnij', () => { api('share', l.map(pathOf)).then(() => { sel.clear(); paint(); }, fail); }]] : []),
      ...(one ? [['name', 'Zmień nazwę', () => rename(one)]] : []), ...(one && /\.zip$/i.test(one.n) ? [['open', 'Rozpakuj', () => work('Rozpakowywanie', () => api('unzip', pathOf(one)))]] : [['zip', 'Spakuj do ZIP', () => zip(l)]])];
  }
  function cut(move) { clip = { paths: [...sel], move }; sel.clear(); paint(); }
  async function work(title, f) {
    if (busy) return; busy = true; sel.clear(); closeMenu(); $('#jt').textContent = T(title); $('#jn').textContent = ''; $('#jp').removeAttribute('value'); const show = setTimeout(() => { $('#job').hidden = false; }, 250); bars();
    try { await f(); say(T('Gotowe')); return true; } catch (e) { fail(e); return false; } finally { busy = false; clearTimeout(show); $('#job').hidden = true; if (where !== null) await again(); else bars(); }
  }
  window.fileStep = (n, d, t) => { $('#jn').textContent = n; if (t) { $('#jp').value = d / t; $('#jn').textContent = Math.floor(d / t * 100) + '% · ' + n; } };
  function ask(title, text, value, yes) {
    const d = $('#dlg'), i = $('#di'); $('#dt').textContent = title; $('#dx').textContent = text || ''; $('#dx').hidden = !text; i.hidden = value == null; i.value = value ?? ''; $('#dn').textContent = T('Anuluj'); $('#dy').textContent = yes || T('Gotowe'); d.returnValue = 'no'; d.showModal();
    if (value != null) { i.focus(); const dot = value.lastIndexOf('.'); i.setSelectionRange(0, dot > 0 ? dot : value.length); }
    return new Promise(r => d.addEventListener('close', () => r(d.returnValue === 'ok' ? value == null ? true : i.value.trim() : null), { once: true }));
  }
  async function rename(e) { const n = await ask(T('Zmień nazwę'), '', e.n, T('Zmień nazwę')); if (n && n !== e.n) work('Zmień nazwę', () => api('rename', pathOf(e), n)); }
  async function mkdir() { const n = await ask(T('Nowy folder'), '', '', T('Gotowe')); if (n) api('mkdir', where, n).then(() => again(), fail); }
  async function remove() { const l = [...sel]; if (await ask(T('Przenieść do Kosza?'), l.length === 1 ? l[0].split('/').pop() : T('Elementy: {0}', l.length), null, T('Usuń'))) work('Usuń', () => api('remove', l)); }
  async function wipe(l) { if (l.length && await ask(T('Usuń na zawsze'), T('Elementy: {0}', l.length) + '. ' + T('Tego nie da się cofnąć.'), null, T('Usuń na zawsze'))) work('Usuń na zawsze', () => api('erase', l)); }
  async function zip(l) { const paths = l.map(pathOf), n = await ask(T('Spakuj do ZIP'), '', (l.length === 1 ? l[0].n.replace(/\.[^.]+$/, '') : where.split('/').pop()) + '.zip', T('Spakuj do ZIP')); if (n) work('Pakowanie', () => api('zip', paths, where, n)); }
  function open(e) { if (where === BIN) { pick(e); return; } if (e.d) go(pathOf(e)); else api('open', pathOf(e)).catch(fail); }
  async function search(q) {
    if (!q.trim()) { found = null; render(); return; } const my = ++turn; $('#view').replaceChildren(el('p', 'empty', T('Szukanie…')));
    try { const r = await api('search', where, q); if (my !== turn) return; found = r; render(); } catch (e) { if (my === turn) { found = null; render(); fail(e); } }
  }

  /* ---------- menu ---------- */
  const closeMenu = () => { $('#menu').hidden = true; };
  function menu(list, x, y) {
    const m = $('#menu'); m.replaceChildren(...list.map(i => { if (!i) return el('hr'); if (typeof i === 'string') return el('h4', '', i); const b = el('button', '', ico(i[0], 21), i[1]); b.onclick = () => { closeMenu(); i[2](); }; return b; })); m.hidden = false;
    const r = m.getBoundingClientRect(); m.style.left = Math.max(8, Math.min(x - r.width, innerWidth - r.width - 8)) + 'px'; m.style.top = Math.max(8, Math.min(y, innerHeight - r.height - 8)) + 'px';
  }
  const fileMenu = (e, x, y) => menu([...(where === BIN ? [] : [['open', T('Otwórz'), () => { sel.clear(); paint(); open(e); }]]), ...actions().map(([i, t, f]) => [i, T(t), f])], x, y);
  $('#more').onclick = v => {
    const r = v.currentTarget.getBoundingClientRect(), mark = s => sort === s ? 'check' : 'sort', by = s => () => { sort = s; mem.set('sort', s); render(); };
    menu(where === BIN ? [['all', T('Zaznacz wszystko'), all], ['bin', T('Usuń na zawsze'), () => wipe(shown.map(e => e.p))]] : [['plus', T('Nowy folder'), mkdir], ['all', T('Zaznacz wszystko'), all], [hidden ? 'check' : 'eye', T('Ukryte pliki'), () => { hidden = !hidden; mem.set('hidden', hidden); render(); }], null, T('Sortuj według'), [mark('n'), T('Nazwa'), by('n')], [mark('t'), T('Data'), by('t')], [mark('s'), T('Rozmiar'), by('s')]], r.right, r.bottom);
  };
  const all = () => { sel = new Set(shown.map(pathOf)); paint(); };
  addEventListener('pointerdown', e => { if (!$('#menu').hidden && !$('#menu').contains(e.target)) { closeMenu(); if (sel.size === 1 && !e.target.closest('#act,.row')) { sel.clear(); paint(); } } }, true);
  $('#home').onclick = () => { if (sel.size) { sel.clear(); paint(); } else go(null); };
  $('#find').onclick = () => { $('#bar').hidden = true; $('#search').hidden = false; $('#q').value = ''; $('#q').focus(); };
  const endSearch = () => { N.stop(); $('#search').hidden = true; $('#bar').hidden = false; found = null; turn++; sel.clear(); render(); };
  $('#qx').onclick = endSearch; $('#search').onsubmit = e => { e.preventDefault(); $('#q').blur(); search($('#q').value); };
  $('#cx').onclick = () => { clip = null; bars(); }; $('#js').onclick = () => N.stop();
  $('#cp').onclick = async () => { const c = clip; if (await work(c.move ? 'Przenoszenie' : 'Kopiowanie', () => api('transfer', c.paths, where, c.move)) && clip === c) { clip = null; bars(); } };
  window.pakerBack = () => {
    if ($('#dlg').open) { $('#dlg').close('no'); return true; } if (!$('#menu').hidden) { closeMenu(); return true; } if (sel.size) { sel.clear(); paint(); return true; } if (!$('#search').hidden) { endSearch(); return true; }
    if (where === null) return false; if (where === BIN || places.some(p => p.path === where && p.total != null)) { go(null); return true; } go(where.slice(0, where.lastIndexOf('/'))); return true;
  };
  /* powrót z ustawień Androida albo z innego programu */
  let had = N.granted(); window.fileState = ok => { if (ok !== had) { had = ok; go(ok ? null : null).then(() => { if (!ok) { where = null; render(); } }); } else if (ok && where !== null && !busy && !sel.size && !found && !$('#dlg').open) go(where, true); };

  document.documentElement.lang = lang; document.title = $('#title').textContent = NAMES[lang]; $('#tag').textContent = T('zajrzy do każdego folderu');
  for (const [id, i, t] of [['find', 'find', 'Szukaj'], ['more', 'more', 'Więcej'], ['qx', 'x', 'Anuluj']]) { $('#' + id).append(ico(i)); $('#' + id).setAttribute('aria-label', T(t)); }
  $('#home').setAttribute('aria-label', T('Pamięć telefonu')); $('#q').placeholder = T('Szukaj'); $('#cx').textContent = T('Anuluj'); $('#js').textContent = T('Zatrzymaj');
  const dark = () => N.theme(getComputedStyle(document.documentElement).colorScheme === 'dark'); new MutationObserver(dark).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); matchMedia('(prefers-color-scheme:dark)').onchange = dark; dark();
  if (had) go(null); else render();
})();
