// Aktualizacja otwartego programu: wracają te same foldery i panel, a w czasie operacji program odmawia.
// Uruchomienie: xvfb-run -a node tests/wznowienie.cjs
const fs = require('fs'), os = require('os'), path = require('path'), assert = require('node:assert/strict'), { spawn } = require('child_process');
const desk = path.join(__dirname, '..');
if (!process.versions.electron) {
  const electron = require(require.resolve('electron', { paths: [desk] })), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'paker-wznow-'));
  const step = (n) => new Promise((ok) => { spawn(electron, ['--no-sandbox', __filename, n], { stdio: 'inherit', env: { ...process.env, PROBA: tmp, PAKER_WZNOWIENIE: path.join(tmp, 'prosby') } }).on('exit', ok); });
  (async () => { for (const n of ['praca', 'powrot']) { assert.equal(await step(n), 0, 'krok: ' + n); console.log('✓', n); } fs.rmSync(tmp, { recursive: true, force: true }); })().catch((e) => { console.error(e.message); process.exit(1); });
} else {
  const { app, BrowserWindow, ipcMain } = require('electron'), tmp = process.env.PROBA, step = process.argv.at(-1), sleep = (n) => new Promise((r) => setTimeout(r, n));
  const asks = process.env.PAKER_WZNOWIENIE, data = path.join(tmp, 'dane'), id = path.basename(process.execPath).replace(/\.exe$/i, '');
  app.setPath('userData', data); app.setPath('desktop', path.join(tmp, 'pulpit')); process.argv.splice(1, process.argv.length, desk);
  setTimeout(() => { console.error('za długo'); app.exit(9); }, 180000);
  const wait = async (f, what) => { for (let i = 0; i < 400; i++) { try { if (await f()) return; } catch { /* jeszcze nie */ } await sleep(60); } throw new Error('czas minął: ' + what); };
  const js = (s) => BrowserWindow.getAllWindows()[0].webContents.executeJavaScript(s);
  const ask = () => { const f = path.join(asks, id + '-' + Date.now() + '.zamknij'); fs.writeFileSync(f, ''); return f; }; // po zgodzie program sam kończy się kodem 0
  const quit = async () => { for (;;) { ask(); await sleep(20000); } }; // świeżo otwarty program może jeszcze czytać dane i raz odmówić
  const refuses = async (what) => { const f = ask(); await wait(() => !fs.existsSync(f), what); await sleep(400); }; // skasowana prośba = odmowa, program działa dalej
  // wolny komputer: strona jest już wczytana, a program dopiero czyta dyski; zapamiętany panel nie może wtedy przepaść
  const handle = ipcMain.handle.bind(ipcMain); ipcMain.handle = (c, f) => handle(c, async (...a) => { if (step === 'powrot' && a[1] === 'places') await sleep(2500); return f(...a); });
  require(path.join(desk, 'desktop/main.cjs'));
  app.whenReady().then(async () => {
    await wait(() => fs.existsSync(path.join(asks, id + '.gotowy')), 'gotowy');
    await wait(() => js('!!(window.fmTest && window.pakerZapiszPrace && fmTest.P[1].path)'), 'program'); await sleep(800); const act = () => js("[...document.querySelectorAll('.pane')].findIndex((p) => p.classList.contains('act'))");
    if (step === 'praca') {
      const t = js('fmTest.X.newdir()').catch(() => {}); await wait(() => js("document.querySelector('dialog[open] input') !== null"), 'okienko'); await refuses('odmowa: wpisywana nazwa'); await js("document.querySelector('dialog[open]').end(null)"); await t;
      await js(`fmTest.go(fmTest.P[1], ${JSON.stringify(tmp)})`); await js("document.querySelector('.pane[data-p=\"1\"]').dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); fmTest.P[1].list.focus()"); await wait(async () => (await act()) === 1, 'prawy panel'); await quit();
    } else { await wait(async () => (await act()) === 1, 'ten sam panel'); assert.equal(await js('fmTest.P[1].path'), tmp); app.exit(0); }
  }).catch((e) => { console.error(e); app.exit(1); });
}
