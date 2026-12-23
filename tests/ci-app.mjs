// Uruchamia gotowy program i klika w nim jak użytkownik (Chrome DevTools Protocol): miejsca, nowy folder, kopiowanie, kosz.
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import assert from 'node:assert/strict';
const p = spawn(process.argv[2], ['--remote-debugging-port=9333', ...process.argv.slice(3)], { stdio: 'ignore' });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const docs = process.env.PAKER_DOCS || os.homedir(); fs.mkdirSync(docs, { recursive: true });
fs.writeFileSync(path.join(docs, 'paker-proba.txt'), 'próba kopiowania');
let t; for (let i = 0; i < 60 && !t; i++) { await wait(1000); try { t = (await (await fetch('http://127.0.0.1:9333/json')).json()).find((x) => x.type === 'page'); } catch { /* jeszcze nie działa */ } }
if (!t) throw new Error('program się nie uruchomił');
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; });
let n = 0; const q = new Map(); ws.onmessage = (m) => { const d = JSON.parse(m.data); if (q.has(d.id)) { q.get(d.id)(d.result); q.delete(d.id); } };
const cdp = (method, params = {}) => new Promise((r) => { q.set(++n, r); ws.send(JSON.stringify({ id: n, method, params })); });
const js = async (expression) => { const r = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails)); return r.result.value; };
const until = async (e, what) => { for (let i = 0; i < 40; i++) { if (await js(e)) { console.log('ok ', what); return; } await wait(500); } throw new Error(what + ' / ' + await js("document.body.innerText.slice(0,1500)")); };
const shot = async (f) => { fs.mkdirSync('shots', { recursive: true }); fs.writeFileSync(`shots/${f}.png`, Buffer.from((await cdp('Page.captureScreenshot')).data, 'base64')); };
await until("document.querySelectorAll('[data-pane=\"0\"] .item').length>=2", 'miejsca'); await until("!!document.querySelector('#paker-settings')&&!!document.querySelector('#paker-ad')", 'ustawienia i pasek'); await shot('miejsca');
console.log(await js("[...document.querySelectorAll('[data-pane=\"0\"] .item')].map(x=>x.innerText.replace(/\\n/g,' ')).join('; ')"));
await js("window.D=places.find(x=>x.place==='documents')||places.find(x=>x.place==='home');task(()=>load([D]))");
await until("[...document.querySelectorAll('[data-pane=\"0\"] .item')].some(x=>x.innerText.includes('paker-proba.txt'))", 'Dokumenty');
await js("$('new').click()"); await until("$('actionDialog').open", 'okno nazwy'); await js("$('dialogInput').value='Paker próba';$('approve').click()");
await until("[...document.querySelectorAll('[data-pane=\"0\"] .item')].some(x=>x.innerText.includes('Paker próba'))", 'nowy folder');
await js("[...document.querySelectorAll('[data-pane=\"0\"] .item')].find(x=>x.innerText.includes('paker-proba.txt')).click()"); await until("!$('copy').disabled", 'zaznaczenie'); await shot('dokumenty');
await js("$('copy').click();[...document.querySelectorAll('[data-pane=\"0\"] .item')].find(x=>x.innerText.includes('Paker próba')).click()"); await until("!$('paste').disabled&&current().name==='Paker próba'", 'wejście do folderu'); await js("$('paste').click()");
await until("[...document.querySelectorAll('[data-pane=\"0\"] .item')].some(x=>x.innerText.includes('paker-proba.txt'))", 'kopia w folderze');
assert.equal(fs.readFileSync(path.join(docs, 'Paker próba', 'paker-proba.txt'), 'utf8'), 'próba kopiowania');
await js("[...document.querySelectorAll('[data-pane=\"0\"] .item')].find(x=>x.innerText.includes('paker-proba.txt')).click()"); await until("!$('trash').disabled", 'zaznaczenie kopii'); await js("$('trash').click()"); await until("$('actionDialog').open", 'pytanie o kosz'); await js("$('approve').click()"); await until("trashEntries.length===1", 'kosz'); await shot('kosz');
assert.ok(!fs.existsSync(path.join(docs, 'Paker próba', 'paker-proba.txt')));
await js("$('up').click()"); await until("current()?.id===D.id", 'wstecz'); await js("$('up').click()"); await until("!current()", 'powrót do miejsc');
fs.rmSync(path.join(docs, 'Paker próba'), { recursive: true }); fs.rmSync(path.join(docs, 'paker-proba.txt'));
ws.close(); p.kill(); console.log('PASS: gotowy program'); process.exit(0);
