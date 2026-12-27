// Prueba de punta a punta del configurador contra el firmware simulado.
//
// Reemplaza navigator.serial por un puerto falso cuyo tráfico va al simulador
// del controlador (amatista-midi: tests/sim_device, la consola real del firmware
// en un pseudo-terminal). Requiere Playwright y el simulador compilado:
//   make -C ../amatista-midi/tests build/sim_device
//   node tests/estrato/e2e.mjs ../amatista-midi/tests/build/sim_device [carpeta-capturas]
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { openSync, readSync, writeSync, closeSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const simPath = process.argv[2];
const shots = process.argv[3];
if (!simPath) { console.error('usage: node e2e.mjs <sim_device> [shots-dir]'); process.exit(2); }
if (shots) mkdirSync(shots, { recursive: true });

let failures = 0, checks = 0;
function ok(cond, what) {
    checks++;
    if (!cond) { failures++; console.log('FAIL ' + what); } else console.log('ok   ' + what);
}

// --- Servidor estático ---
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg' };
const server = createServer(async (req, res) => {
    try {
        const path = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
        const body = await readFile(path.endsWith('/') ? path + 'index.html' : path);
        res.writeHead(200, { 'content-type': types[extname(path)] || 'application/octet-stream' });
        res.end(body);
    } catch (e) { res.writeHead(404); res.end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

// --- Simulador ---
const sim = spawn(simPath, [], { stdio: ['ignore', 'pipe', 'pipe'] });
let simErr = '';
sim.stderr.on('data', d => { simErr += d; });
const slave = await new Promise(r => sim.stdout.once('data', d => r(String(d).trim())));
const { O_RDWR, O_NONBLOCK, O_NOCTTY } = (await import('node:fs')).constants;
const pty = openSync(slave, O_RDWR | O_NONBLOCK | O_NOCTTY);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('dialog', d => d.accept());

await page.exposeFunction('__serialWrite', (bytes) => { writeSync(pty, Buffer.from(bytes)); });
await page.exposeFunction('__serialRead', () => {
    const buf = Buffer.alloc(4096);
    try { const n = readSync(pty, buf, 0, buf.length, null); return Array.from(buf.subarray(0, n)); }
    catch (e) { return []; }   // EAGAIN: no hay nada
});

await page.addInitScript(() => {
    class FakePort extends EventTarget {
        async open() {
            this.readable = new ReadableStream({
                async pull(ctrl) {
                    for (;;) {
                        const b = await window.__serialRead();
                        if (b.length) { ctrl.enqueue(new Uint8Array(b)); return; }
                        await new Promise(r => setTimeout(r, 10));
                    }
                }
            });
            this.writable = new WritableStream({ async write(chunk) { await window.__serialWrite(Array.from(chunk)); } });
        }
        async setSignals() { }
        async close() { }
        getInfo() { return { usbVendorId: 0x1B4F, usbProductId: 0x9206 }; }
    }
    const serial = new EventTarget();
    serial.requestPort = async () => (window.__port = new FakePort());
    serial.getPorts = async () => [];
    Object.defineProperty(navigator, 'serial', { value: serial });
    localStorage.clear();
});

try {
    await page.goto(base + '/estrato-config.html');
    await page.click('#ec-connect');
    await page.waitForSelector('#ec-save:not([hidden])', { timeout: 10000 });
    ok(/\d+\.\d+\.\d+/.test(await page.textContent('#ec-status-sub')), 'conecta y lee la versión');
    ok((await page.textContent('[data-fs="5"] .ec-fs-name')) === 'Preset 0'
        && (await page.textContent('[data-fs="5"] .ec-fs-sub')) === 'PC 0', 'lee la configuración de fábrica');

    // Armar 3 bancos: FS6 = banco siguiente en todos, FS1 del banco 2 = CC 90 momentary,
    // FS1 del banco 3 = PC 5 canal 2 + banco 1; EXP2 apagado; tiempo largo 700.
    await page.click('[data-fs="6"]');
    await page.selectOption('.ec-msg select', 'BANK_UP');
    await page.click('.ec-bank-add');
    await page.click('[data-fs="6"]');
    await page.check('.ec-check input');
    await page.click('[data-fs="1"]');
    await page.fill('.ec-msg input[type=number]', '90');
    await page.press('.ec-msg input[type=number]', 'Enter');
    await page.click('.ec-mode:nth-child(2)');
    await page.fill('.ec-name input', 'Boost');
    await page.click('.ec-bank-add');
    await page.click('[data-fs="1"]');
    await page.selectOption('.ec-msg select', 'PC');
    await page.fill('.ec-msg input[type=number]', '5');
    await page.press('.ec-msg input[type=number]', 'Enter');
    await page.click('.ec-msg .ec-adv summary');
    await page.selectOption('.ec-msg .ec-adv select', '2');
    await page.click('.ec-add');
    await page.locator('.ec-msg').nth(1).locator('select').first().selectOption('BANK');
    await page.click('.ec-exp:nth-child(2)');
    await page.uncheck('.ec-check input');
    await page.click('#ec-global-btn');
    await page.$eval('.ec-panel input[type=range]', (r) => { r.value = '700'; r.dispatchEvent(new Event('change')); });
    ok((await page.textContent('.ec-range-val')) === '0,7 s', 'tiempo de pisada larga en segundos');
    ok(!(await page.isHidden('#ec-dirty')) && !(await page.isHidden('#ec-savebar')), 'avisa que hay cambios sin guardar');
    if (shots) await page.screenshot({ path: join(shots, 'e2e-edit.png'), fullPage: false });

    await page.click('#ec-save');
    await page.waitForFunction(() => /Guardado|Saved|No se pudo|Could not|error/i.test(document.getElementById('ec-modal-title').textContent) && !document.getElementById('ec-modal').hidden, null, { timeout: 60000 });
    const title = await page.textContent('#ec-modal-title');
    ok(/Guardado/.test(title), 'guarda: ' + title + ' ' + (await page.textContent('#ec-modal-body')));
    if (shots) await page.screenshot({ path: join(shots, 'e2e-saved.png') });
    await page.click('#ec-modal-actions button');
    ok(await page.isHidden('#ec-dirty') && await page.isHidden('#ec-savebar'), 'sin cambios pendientes tras guardar');

    // Leer de nuevo desde el controlador: lo mismo, con los nombres conservados
    const before = await page.textContent('#ec-text');
    await page.click('#ec-read');
    await page.waitForFunction(() => document.getElementById('ec-modal').hidden);
    const after = await page.textContent('#ec-text');
    ok(before === after, 'leer de ESTRATO da lo mismo que se guardó');
    ok(after.includes('FS1 = CC 90 MOMENTARY') && after.includes('# Boost'), 'banco 2 con nombre');
    ok(after.includes('FS1 = PC 5 CH 2 + BANK 1'), 'banco 3: cadena con banco');
    ok(after.includes('FS6 = BANK +1') && after.includes('EXP2 = CC 7 OFF') && after.includes('LONGTIME = 700'), 'comunes y globales');
    ok((await page.$$('.ec-bank:not(.ec-bank-add)')).length === 3, '3 bancos');
} catch (e) {
    failures++;
    console.log('FAIL excepción: ' + e.message);
    if (shots) await page.screenshot({ path: join(shots, 'e2e-error.png'), fullPage: true });
}
ok(errors.length === 0, 'sin errores en la consola del navegador' + (errors.length ? ': ' + errors.join(' | ') : ''));

await browser.close();
server.close();
sim.kill('SIGTERM');
await new Promise(r => sim.on('exit', r));
const finalCfg = simErr.split('\n');
ok(finalCfg.includes('LONGTIME = 700') && finalCfg.some(l => l.startsWith('saves=1')), 'el simulador terminó con la configuración guardada una vez');
closeSync(pty);
console.log(`${checks} checks, ${failures} failures`);
process.exit(failures ? 1 : 0);
