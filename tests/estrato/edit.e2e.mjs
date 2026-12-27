// Prueba de la pestaña «Editar»: textos de la pedalera, LEDs, botones de un toque,
// aviso de CC repetido, gráfico del pedal, resumen, segundos y la fila del celular.
// No necesita la placa ni el simulador.
//   node tests/estrato/edit.e2e.mjs [carpeta-capturas]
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
const errors = [];
async function newPage(viewport) {
    const page = await browser.newPage({ viewport });
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('dialog', d => d.accept());
    await page.addInitScript(() => localStorage.clear());
    await page.goto(base + '/estrato-config.html');
    await page.waitForSelector('[data-fs="1"]');
    return page;
}
const txt = (page, sel) => page.textContent(sel).then(s => s.trim());

try {
    const page = await newPage({ width: 1280, height: 1000 });

    // Pedalera en palabras, con el detalle MIDI abajo
    ok(await txt(page, '[data-fs="1"] .ec-fs-name') === 'Efecto on/off' && await txt(page, '[data-fs="1"] .ec-fs-sub') === 'CC 80', 'FS1: efecto on/off · CC 80');
    ok(await txt(page, '[data-fs="3"] .ec-fs-name') === 'Efecto momentáneo', 'FS3: efecto momentáneo');
    ok(await txt(page, '[data-fs="6"] .ec-fs-name') === 'Preset 1', 'FS6: preset 1');
    ok(await page.$('#ec-switches .ec-led.on') === null, 'en Editar los LEDs están apagados');
    ok(await txt(page, '#ec-exps .ec-exp:nth-child(1) .ec-exp-sub') === 'Expresión · CC 11', 'EXP1: expresión · CC 11');
    ok(await page.isHidden('.ec-jump'), 'la fila del celular no aparece en escritorio');
    ok(await page.isHidden('#ec-savebar'), 'sin conexión no hay barra de guardar');

    // Nombre del switch
    await page.fill('.ec-name input', 'Drive');
    ok(await txt(page, '[data-fs="1"] .ec-fs-name') === 'Drive' && await txt(page, '[data-fs="1"] .ec-fs-sub') === 'CC 80', 'con nombre: Drive · CC 80');

    // CC repetido: aviso y botón para usar uno libre
    await page.click('[data-fs="2"]');
    ok(await page.$('.ec-msg .ec-warn') === null, 'CC 81 no se repite: sin aviso');
    await page.fill('.ec-msg input[type=number]', '80');
    await page.press('.ec-msg input[type=number]', 'Enter');
    ok(/FS1 también usa el CC 80/.test(await txt(page, '.ec-msg .ec-warn')), 'avisa que FS1 usa el CC 80');
    ok(/\(81\)/.test(await txt(page, '.ec-msg .ec-quick-btn')), 'ofrece el CC libre 81');
    await page.click('.ec-msg .ec-quick-btn');
    ok(await page.inputValue('.ec-msg input[type=number]') === '81' && await page.$('.ec-msg .ec-warn') === null, 'un toque y queda en CC 81');

    // Sin función
    await page.selectOption('.ec-msg select', 'NONE');
    ok(await page.$eval('[data-fs="2"]', b => b.classList.contains('is-empty')) && await txt(page, '[data-fs="2"] .ec-fs-name') === 'Sin función', 'FS2 sin función, atenuado');
    ok(await page.$('.ec-panel .ec-msg select') !== null, 'el selector vacío va en el mismo recuadro');

    // Pisada larga: punto en la pestaña y resumen con las dos funciones
    await page.click('[data-fs="5"]');
    await page.click('.ec-tab:nth-child(2)');
    ok(/0,5 s/.test(await txt(page, '.ec-panel-help')), 'la ayuda de pisada larga usa segundos');
    ok(/no hace nada/.test(await txt(page, '.ec-summary')), 'resumen: la pisada larga no hace nada');
    await page.selectOption('.ec-msg select', 'PC_UP');
    ok(await page.$('.ec-tab-dot') !== null, 'la pestaña marca que hay pisada larga');
    const sum = await txt(page, '.ec-summary');
    ok(/Al pisar, elige el preset 0/.test(sum) && /Al mantenerlo pisado, pasa al preset siguiente/.test(sum), 'resumen con las dos funciones');

    // Pedal: botones típicos, curvas y gráfico con la misma cuenta que el firmware
    await page.click('#ec-exps .ec-exp:nth-child(1)');
    await page.click('.ec-quick-btn:has-text("Volumen")');
    ok(await page.inputValue('.ec-panel input[type=number]') === '7' && await txt(page, '#ec-exps .ec-exp:nth-child(1) .ec-exp-sub') === 'Volumen · CC 7', 'un toque: volumen CC 7');
    const y = () => page.$eval('.ec-graph-line', l => {
        const p = l.getAttribute('points').split(' ').map(s => s.split(',').map(Number));
        const top = 8, h = 110 - 8 - 20;
        return Math.round((top + h - p[32][1]) / h * 127);   // mitad del recorrido
    });
    ok(await y() === 64, 'lineal: a mitad del recorrido envía 64');
    await page.click('[data-curve="SOFT"]');
    ok(await y() === 32, 'suave (x²): a mitad envía 32');
    await page.click('[data-curve="HARD"]');
    ok(await y() === 90, 'rápida (√x): a mitad envía 90');
    await page.check('.ec-check input >> nth=1');
    ok(await y() === 90 && await page.$eval('.ec-graph-line', l => l.getAttribute('points').startsWith('30.0,8.0 ')), 'invertido: arranca arriba');
    ok(/EXP1 = CC 7 CURVE HARD INVERT/.test(await txt(page, '#ec-text')), 'el archivo refleja los cambios');

    // Ajustes generales: segundos
    await page.click('#ec-global-btn');
    ok(await txt(page, '.ec-range-val') === '0,5 s', 'pisada larga: 0,5 s');
    await page.$eval('.ec-panel input[type=range]', r => { r.value = '1250'; r.dispatchEvent(new Event('change')); });
    ok(await txt(page, '.ec-range-val') === '1,25 s' && /LONGTIME = 1250/.test(await txt(page, '#ec-text')), '1,25 s = LONGTIME 1250');

    // Barra de guardar: aparece con ESTRATO conectado y cambios
    await page.evaluate(() => { const E = window.EstratoConfig; E.state.link = { port: {} }; E.state.deviceText = 'otro'; E.render(); });
    ok(!(await page.isHidden('#ec-savebar')), 'conectado con cambios: barra de guardar');
    await page.click('#ec-mode-test');
    ok(await page.isHidden('#ec-savebar'), 'en Probar no aparece');
    await page.evaluate(() => { window.EstratoConfig.state.link = null; });
    await page.click('#ec-mode-edit');

    await page.click('.lang-btn[data-lang=en]');
    ok(await txt(page, '[data-fs="6"] .ec-fs-name') === 'Preset 1' && await txt(page, '[data-fs="1"] .ec-fs-sub') === 'CC 80', 'en inglés');
    if (shots) await page.screenshot({ path: join(shots, 'edit-desktop.png') });
    await page.close();

    // Celular: fila para pasar de un control a otro, sin desbordar la página
    for (const width of [320, 390]) {
        const m = await newPage({ width, height: 800 });
        ok(!(await m.isHidden('.ec-jump')), width + ' px: aparece la fila');
        const fit = await m.evaluate(() => {
            const j = document.querySelector('.ec-jump');
            return j.scrollWidth <= j.clientWidth && document.documentElement.scrollWidth <= window.innerWidth;
        });
        ok(fit, width + ' px: la fila y la página entran en el ancho');
        await m.click('.ec-jump-btn[title=FS4]');
        ok(/FS4/.test(await txt(m, '.ec-panel-title')), width + ' px: salta a FS4');
        await m.click('.ec-jump-btn[title=EXP2]');
        ok(/expresión 2/.test(await txt(m, '.ec-panel-title')), width + ' px: salta a EXP2');
        if (shots) await m.screenshot({ path: join(shots, `edit-mobile-${width}.png`) });
        await m.close();
    }
} catch (e) {
    failures++;
    console.log('FAIL excepción: ' + e.message);
}
ok(errors.length === 0, 'sin errores en la consola' + (errors.length ? ': ' + errors.join(' | ') : ''));
await browser.close();
server.close();
console.log(`${checks} checks, ${failures} failures`);
process.exit(failures ? 1 : 0);
