// Prueba del modo «Probar» con un Web MIDI falso (no necesita la placa ni el simulador).
//   node tests/estrato/testmode.e2e.mjs [carpeta-capturas]
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../..');
const shots = process.argv[2];
if (shots) await mkdir(shots, { recursive: true });

let checks = 0, failures = 0;
function ok(cond, what) { checks++; if (!cond) failures++; console.log((cond ? 'ok   ' : 'FAIL ') + what); }

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg' };
const server = createServer(async (req, res) => {
    try {
        const path = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
        res.writeHead(200, { 'content-type': types[extname(path)] || 'application/octet-stream' });
        res.end(await readFile(path));
    } catch (e) { res.writeHead(404); res.end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('dialog', d => d.accept());

await page.addInitScript(() => {
    localStorage.clear();
    const input = { id: 'in1', name: 'ESTRATO01', state: 'connected', onmidimessage: null, async open() { } };
    const other = { id: 'in2', name: 'IAC Bus 1', state: 'connected', onmidimessage: null, async open() { } };
    window.__sent = [];
    const out = { id: 'out1', name: 'ESTRATO01', state: 'connected', async open() { }, send(b) { window.__sent.push([...b]); } };
    const outOther = { id: 'out2', name: 'IAC Bus 1', state: 'connected', async open() { }, send() { } };
    window.__midi = (bytes) => input.onmidimessage && input.onmidimessage({ data: new Uint8Array(bytes) });
    navigator.requestMIDIAccess = async () => ({ inputs: new Map([['in2', other], ['in1', input]]), outputs: new Map([['out2', outOther], ['out1', out]]), onstatechange: null });
});

const send = (b) => page.evaluate((x) => window.__midi(x), b);
const frame = () => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));

try {
    await page.goto(base + '/estrato-config.html');
    await page.click('#ec-mode-test');
    await page.waitForSelector('.ec-test-status.listening');
    ok(/ESTRATO01/.test(await page.textContent('.ec-test-status')), 'elige sola la entrada ESTRATO01');
    ok(await page.isHidden('.ec-bank-add'), 'en Probar no se editan bancos');

    await send([0xB0, 80, 127]); await frame();
    ok(await page.$('[data-fs="1"] .ec-led.on') !== null, 'FS1 prende su LED');
    ok(/FS1 · prende/.test(await page.textContent('.ec-log li')), 'registro: FS1 prende');
    await send([0xB0, 80, 0]); await frame();
    ok(await page.$('[data-fs="1"] .ec-led.on') === null, 'FS1 apaga su LED');
    await send([0xC0, 1]); await frame();
    ok(await page.$('[data-fs="6"].is-done') !== null, 'FS6 respondió (PC 1)');
    ok(/2\/6/.test(await page.textContent('#ec-test-live')), 'checklist 2/6');
    for (let v = 0; v <= 127; v += 7) await send([0xB0, 11, v]);
    await send([0xB0, 11, 127]); await frame();
    const live = await page.textContent('#ec-test-live');
    ok(/✓ mínimo 0/.test(live) && /✓ máximo 127/.test(live), 'EXP1 recorrió de 0 a 127');
    ok((await page.$$('.ec-log li')).length === 4, 'el pedal ocupa una sola línea del registro');
    await send([0xB0, 99, 1]); await frame();
    ok(/no coincide/.test(await page.textContent('.ec-log li')), 'mensaje desconocido');
    if (shots) await page.screenshot({ path: join(shots, 'test-mode.png'), fullPage: false });

    // Enviar a ESTRATO: sale por la salida del mismo nombre y los LEDs siguen como en el firmware
    const sent = () => page.evaluate(() => window.__sent.splice(0));
    ok(await page.$('.ec-send') !== null, 'bloque Enviar a ESTRATO');
    ok(await page.$eval('.ec-send select', s => s.selectedOptions[0].textContent) === 'ESTRATO01', 'elige la salida ESTRATO01');
    await page.selectOption('.ec-send .ec-field:nth-of-type(2) select', '0');   // copiar de FS1
    await page.click('.ec-send-btn'); await frame();
    ok(JSON.stringify(await sent()) === '[[176,80,127]]', 'envía CC 80 = 127 por el canal 1');
    ok(await page.$('[data-fs="1"] .ec-led.on') !== null, 'FS1 prende su LED como en el equipo');
    ok(/enviado a ESTRATO · FS1 · prende/.test(await page.textContent('.ec-log li.sent')), 'registro: enviado y quién lo sigue');
    await page.fill('.ec-send-row .ec-field:nth-child(4) input', '0');
    await page.click('.ec-send-btn'); await frame();
    ok(JSON.stringify(await sent()) === '[[176,80,0]]' && await page.$('[data-fs="1"] .ec-led.on') === null, 'CC 80 = 0 apaga FS1');
    await page.selectOption('.ec-send-row .ec-field:nth-child(1) select', 'PC');
    await page.fill('.ec-send-row .ec-field:nth-child(3) input', '0');
    await page.click('.ec-send-btn'); await frame();
    ok(JSON.stringify(await sent()) === '[[192,0]]', 'envía PC 0');
    ok(await page.$('[data-fs="5"] .ec-led.on') !== null && await page.$('[data-fs="6"] .ec-led.on') === null, 'PC 0: LED de FS5, se apaga el de FS6');
    if (shots) await page.screenshot({ path: join(shots, 'test-mode-send.png'), fullPage: false });

    // Con bancos: un mensaje que solo existe en el banco 2 cambia el banco mostrado
    await page.click('#ec-mode-edit');
    await page.setInputFiles('#ec-open', join(here, 'fixtures', 'ejemplo_bancos.txt'));
    await page.click('#ec-modal-actions button');
    await page.click('#ec-mode-test');
    await send([0xB0, 84, 127]); await frame();
    ok(/BANCO 2/i.test(await page.textContent('.ec-bank.is-sel')), 'deduce el banco 2');
    ok(/banco 2/.test(await page.textContent('.ec-log li')), 'el registro lo indica');
    ok(/Boost/.test(await page.textContent('.ec-log li')), 'usa el nombre del switch');

    await page.click('.lang-btn[data-lang=en]');
    ok(/Footswitches that responded/.test(await page.textContent('#ec-test-live')), 'en inglés');
    if (shots) await page.screenshot({ path: join(shots, 'test-mode-banks.png'), fullPage: false });
} catch (e) {
    failures++;
    console.log('FAIL excepción: ' + e.message);
}
ok(errors.length === 0, 'sin errores en la consola' + (errors.length ? ': ' + errors.join(' | ') : ''));
await browser.close();
server.close();
console.log(`${checks} checks, ${failures} failures`);
process.exit(failures ? 1 : 0);
