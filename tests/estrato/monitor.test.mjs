// Tests del modo prueba: deducción del switch a partir del MIDI recibido.
//   node tests/estrato/monitor.test.mjs
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const F = require('../../estrato-config-format.js');
const M = require('../../estrato-config-monitor.js');

let checks = 0, failures = 0;
function eq(actual, expected, what) {
    checks++;
    const a = JSON.stringify(actual), e = JSON.stringify(expected);
    if (a !== e) { failures++; console.log(`FAIL ${what}\n  expected: ${e}\n  actual:   ${a}`); }
}
const cc = (ch, n, v) => [0xB0 | (ch - 1), n, v];
const pc = (ch, n) => [0xC0 | (ch - 1), n];
const non = (ch, n, v) => [0x90 | (ch - 1), n, v];
const noff = (ch, n) => [0x80 | (ch - 1), n, 0];
const where = (e) => e ? e.hits.map(h => 'FS' + (h.index + 1) + (h.long ? 'L' : '') + ':' + h.role) : null;

// decode
eq(M.decode(cc(3, 80, 127)), { type: 'CC', channel: 3, number: 80, value: 127 }, 'decode CC');
eq(M.decode(non(1, 60, 0)).type, 'NOTE_OFF', 'note on con velocidad 0 = note off');
eq(M.decode([0xF8]), null, 'clock se ignora');
eq(M.decode(pc(16, 5)), { type: 'PC', channel: 16, number: 5, value: 0 }, 'decode PC');

// Fábrica: FS1/FS2 CC 80/81 toggle, FS3/FS4 82/83 momentary, FS5/FS6 PC 0/1
{
    const cfg = F.factoryConfig();
    const mon = new M.Monitor();
    eq(where(mon.handle(cfg, cc(1, 80, 127), 0)), ['FS1:on'], 'FS1 prende');
    eq(mon.ledsOf(0)[0], true, 'LED FS1 encendido');
    eq(where(mon.handle(cfg, cc(1, 80, 0), 0)), ['FS1:off'], 'FS1 apaga');
    eq(mon.ledsOf(0)[0], false, 'LED FS1 apagado');
    mon.handle(cfg, cc(1, 82, 127), 0);
    eq(mon.ledsOf(0)[2], true, 'FS3 momentary encendido mientras se pisa');
    mon.handle(cfg, cc(1, 82, 0), 0);
    eq(mon.ledsOf(0)[2], false, 'FS3 suelto');
    eq(where(mon.handle(cfg, pc(1, 1), 0)), ['FS6:on'], 'PC 1 = FS6');
    eq([mon.ledsOf(0)[4], mon.ledsOf(0)[5]], [false, true], 'LED radio: FS6 sí, FS5 no');
    mon.handle(cfg, pc(1, 0), 0);
    eq([mon.ledsOf(0)[4], mon.ledsOf(0)[5]], [true, false], 'LED radio: FS5');
    eq(where(mon.handle(cfg, cc(2, 80, 127), 0)), [], 'otro canal: no es de ningún switch');
    eq([...mon.responded].sort(), [0, 2, 4, 5], 'switches que respondieron');

    // Pedales
    for (const v of [0, 40, 127, 90]) mon.handle(cfg, cc(1, 11, v), 0);
    eq(mon.exp[0], { value: 90, min: 0, max: 127 }, 'EXP1 valor y extremos');
    eq(mon.expRange(cfg, 0).reachedMin && mon.expRange(cfg, 0).reachedMax, true, 'EXP1 recorrió todo');
    eq(mon.log[0].repeat, 4, 'los valores del pedal se agrupan en una línea');
    mon.handle(cfg, cc(1, 7, 64), 0);
    eq(mon.expRange(cfg, 1).reachedMax, false, 'EXP2 no llegó al máximo');
}

// Notas, trigger, pisada larga, PC +1, PCRESET
{
    const cfg = F.parseFile([
        'PCRESET = ON',
        'FS1 = NOTE 60 TRIGGER', 'FS2 = CC 70 ON 100 OFF 10', 'FS3 = PC +1 MIN 2 MAX 5',
        'FS4 = PC 9', 'FS5 = CC 71 TRIGGER ON 3', 'FS6 = OFF', 'FS6 LONG = CC 72 MOMENTARY'
    ].join('\n')).config;
    const mon = new M.Monitor();
    eq(where(mon.handle(cfg, non(1, 60, 127), 0)), ['FS1:on'], 'nota');
    eq(mon.isFlashing(0, 100), true, 'trigger destella');
    eq(where(mon.handle(cfg, noff(1, 60), 0)), ['FS1:off'], 'nota off');
    eq(where(mon.handle(cfg, cc(1, 70, 100), 0)), ['FS2:on'], 'valor ON propio');
    eq(where(mon.handle(cfg, cc(1, 70, 10), 0)), ['FS2:off'], 'valor OFF propio');
    mon.handle(cfg, cc(1, 70, 100), 0);
    eq(where(mon.handle(cfg, pc(1, 3), 0)), ['FS3:step'], 'PC dentro del rango: preset siguiente');
    eq(mon.ledsOf(0)[1], false, 'PCRESET apaga el toggle del canal');
    eq(where(mon.handle(cfg, pc(1, 9), 0)), ['FS4:on'], 'PC fijo gana al rango');
    eq(where(mon.handle(cfg, cc(1, 71, 0), 0)), [], 'trigger con otro valor: no');
    eq(where(mon.handle(cfg, cc(1, 72, 127), 0)), ['FS6L:on'], 'pisada larga');
    eq(mon.isFlashing(5, 100), true, 'la larga destella el LED');
}

// Bancos: si el mensaje solo existe en otro banco, se deduce el cambio
{
    const cfg = F.parseFile(readFileSync(join(here, 'fixtures', 'ejemplo_bancos.txt'), 'utf8')).config;
    const mon = new M.Monitor();
    eq(where(mon.handle(cfg, cc(1, 80, 127), 0)), ['FS1:on'], 'banco 1: FS1 CC 80');
    const e = mon.handle(cfg, cc(1, 84, 127), 0);
    eq([e.bank, e.bankGuessed, where(e)], [1, true, ['FS1:on']], 'CC 84 solo está en el banco 2');
    eq(mon.bank, 1, 'sigue en el banco 2');
    const e2 = mon.handle(cfg, cc(1, 81, 127), 0);
    eq([e2.bank, where(e2)], [1, ['FS3:on']], 'CC 81 en el banco 2 es FS3 (cadena)');
    eq(mon.ledsOf(0)[0], true, 'el banco 1 recuerda su toggle');
    const e3 = mon.handle(cfg, pc(2, 3), 0);
    eq([e3.bank, where(e3)], [2, ['FS4:on']], 'PC 3 canal 2: banco 3 FS4');
}

// Enviado al controlador (FW 0.10.0): los toggles siguen al software, en todos los bancos
{
    const cfg = F.parseFile([
        'PCRESET = ON', 'FS1 = CC 80', 'FS2 = CC 70 ON 10 OFF 90', 'FS3 = CC 82 MOMENTARY',
        'FS4 = NOTE 38 TOGGLE', 'FS5 = PC 0', 'FS6 = PC 1'
    ].join('\n')).config;
    const mon = new M.Monitor();
    eq(where(mon.applySent(cfg, cc(1, 80, 64), 0)), ['FS1:on'], '64 está más cerca de 127');
    eq(mon.ledsOf(0)[0], true, 'FS1 encendido');
    eq(mon.responded.size, 0, 'enviar no cuenta como respuesta');
    eq(where(mon.applySent(cfg, cc(1, 80, 63), 0)), ['FS1:off'], '63 apaga');
    eq(where(mon.applySent(cfg, cc(1, 70, 20), 0)), ['FS2:on'], 'ON 10 / OFF 90: 20 enciende');
    eq(where(mon.applySent(cfg, cc(1, 70, 50), 0)), [], 'a igual distancia: nada');
    eq(where(mon.applySent(cfg, cc(1, 82, 127), 0)), [], 'MOMENTARY no sigue');
    eq(where(mon.applySent(cfg, cc(2, 80, 127), 0)), [], 'otro canal');
    eq(where(mon.applySent(cfg, non(1, 38, 1), 0)), ['FS4:on'], 'nota');
    eq(where(mon.applySent(cfg, noff(1, 38), 0)), ['FS4:off'], 'nota off');
    eq(where(mon.applySent(cfg, pc(1, 1), 0)), ['FS6:on'], 'PC 1');
    eq([mon.ledsOf(0)[4], mon.ledsOf(0)[5], mon.ledsOf(0)[1]], [false, true, false], 'radio y PCRESET');
    eq(mon.log[0].sent, true, 'el registro lo marca como enviado');

    const banks = F.parseFile(readFileSync(join(here, 'fixtures', 'ejemplo_bancos.txt'), 'utf8')).config;
    const m2 = new M.Monitor();
    m2.applySent(banks, cc(1, 84, 127), 0);
    eq([m2.bank, m2.ledsOf(1)[0]], [0, true], 'actualiza el banco 2 sin cambiar el banco mostrado');
}

console.log(`${checks} checks, ${failures} failures`);
process.exit(failures ? 1 : 0);
