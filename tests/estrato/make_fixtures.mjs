// Genera tests/estrato/fixtures/oracle.json con las respuestas del firmware real.
//
// Requiere el repo amatista-midi y compilar el oráculo (la consola del firmware
// leyendo stdin):
//   FW=../amatista-midi/firmware/controlador_midi
//   g++ -std=c++11 -O1 -I$FW -o /tmp/oracle tests/estrato/oracle.cpp \
//       $FW/config.cpp $FW/console.cpp $FW/storage.cpp
//   node tests/estrato/make_fixtures.mjs /tmp/oracle
//
// Volver a generarlo cuando cambie el formato en el firmware.
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const oracle = process.argv[2];
if (!oracle) { console.error('usage: node make_fixtures.mjs <oracle>'); process.exit(2); }

function run(input) {
    const r = spawnSync(oracle, { input, encoding: 'utf8' });
    if (r.status !== 0) throw new Error('oracle failed: ' + r.stderr);
    return r.stdout.split('\n').filter((l, i, a) => !(i === a.length - 1 && l === ''));
}

// CHECK + BEGIN + SHOW de un archivo, como lo hace el configurador.
// Se guarda la respuesta de CHECK y, si pasó, la de BEGIN y el SHOW (sin cabecera ni OK).
function sendFile(lines) {
    const body = lines.join('\n') + '\n';
    const out = run('CHECK\n' + body + 'END\nBEGIN\n' + body + 'END\nSHOW\n');
    const end = out.findIndex((l, i) => i > 0 && /^(OK|ERR) /.test(l) && !l.startsWith('ERR line'));
    const check = out.slice(0, end + 1);
    if (!out[end].startsWith('OK')) return { check };
    const saved = out[end + 2];
    const show = out.slice(end + 4, -1);
    return { check, saved, show };
}

// --- Corpus de líneas: casos a mano + aleatorios con semilla fija ---
const manual = [
    'CHANNEL = 1', 'CHANNEL 16', 'CHANNEL = 0', 'CHANNEL = 17', 'CHANNEL', 'CHANNEL = x', 'CHANNEL = 2 3',
    'PCRESET = ON', 'pcreset off', 'PCRESET', 'PCRESET = YES', 'PCRESET ON OFF',
    'LONGTIME = 200', 'LONGTIME = 3000', 'LONGTIME = 199', 'LONGTIME = 3001', 'LONGTIME = 99999999',
    'BANK 1', 'BANK 4', 'BANK 5', 'BANK 0', 'BANK', 'BANK 2 # verso', 'BANK 2 X',
    'FS1 = CC 80', 'fs1 = cc 80 momentary', 'FS2 = CC 81 TOGGLE CH 2 ON 100 OFF 5', 'FS3 = CC 82 CH2',
    'FS3 = CC 82 CH', 'FS3 = CC 82 CH 17', 'FS3 = CC 82 CHX', 'FS3 = CC 82 CH17', 'FS3 = CC 128', 'FS3 = CC',
    'FS4 = NOTE 60 TRIGGER ON 90', 'FS4 = NOTE 60 OFF 3', 'FS5 = PC 0', 'FS5 = PC 127 CH 16', 'FS5 = PC 5 TOGGLE',
    'FS6 = PC +1', 'FS6 = PC UP MAX 7', 'FS6 = PC -1 MIN 3 MAX 9 NOWRAP', 'FS6 = PC DOWN MIN 10 MAX 2',
    'FS6 = PC +1 MIN', 'FS6 = PC +1 + PC -1', 'FS6 = PC 3 MIN 2', 'FS6 = BANK +1', 'FS6 = BANK -1', 'FS6 = BANK UP',
    'FS6 = BANK 3', 'FS6 = BANK 5', 'FS6 = BANK', 'FS6 = BANK 1 + BANK 2', 'FS6 = BANK 2 CH 3', 'FS6 = PC 3 + BANK 2',
    'FS1 LONG = PC 0', 'FS1 LONG = OFF', 'FS1 LONG', 'FS1 = OFF', 'FS1 = OFF + CC 3', 'FS1 = OFF 3', 'FS1 = CC 3 + OFF',
    'FS1 = CC 1 + CC 2 + CC 3 + CC 4', 'FS1 = CC 1 + CC 2 + CC 3 + CC 4 + CC 5', 'FS1 = CC 1 TOGGLE + CC 2 MOMENTARY',
    'FS1 = CC 1 TRIGGER + CC 2 TRIGGER', 'FS1 = PC 5 CH 2 + CC 80 ON 127', 'FS1 = CC 80 +', 'FS1 = + CC 80', 'FS1 = CC 80 + + CC 3',
    'FS1 = XX', 'FS7 = CC 1', 'FS0 = CC 1', 'FS = CC 1', 'FS10 = CC 1', 'FOO = 3', 'KNOB = CC 3',
    'EXP = CC 11', 'EXP1 = CC 11 CURVE SOFT', 'EXP2 = CC 7 MIN 10 MAX 100 INVERT CH 3', 'EXP2 = OFF', 'EXP2 = CC 7 OFF',
    'EXP1 = CC 4 CURVE', 'EXP1 = CC 4 CURVE BENT', 'EXP1 = PC 3', 'EXP1', 'EXP1 = CC', 'EXP3 = CC 3', 'EXP1 = CC 3 MIN 200',
    'EXP1 = CC 3 HARD', 'EXP1 = CC 3 CURVE HARD MIN 3', 'EXP2 = OFF CC 3',
    '', '   ', '# solo comentario', 'FS1 = CC 80 # Drive', 'FS1=CC80', 'FS1 = CC 080', 'FS1 = CC 8a',
    'FS1 = CC 80 ' + 'TOGGLE '.repeat(50), 'FS1 = CC 80 # ' + 'x'.repeat(170), 'FS1\t=\tCC\t80',
    'FS2 = NOTE 0 MOMENTARY CH 1 ON 0', 'FS2 = CC 5 ON', 'FS2 = CC 5 ON 128', 'FS2 = CC 5 OFF x',
    'FS2 = PC +1 NOWRAP', 'FS2 = PC 1 NOWRAP', 'FS2 = CC 1 MIN 3', 'FS2 = PC -1 MIN 0 MAX 0', 'FS2 = CC 1 + PC +1 + BANK -1 + NOTE 3 TRIGGER',
    'FS2 = cc 1 + pc up max 5 + bank down', 'FS2 = PC +1 MAX 7 CH 3 MIN 2'
];

let seed = 12345;
function rnd(n) { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n; }
const vocab = ['CC', 'PC', 'NOTE', 'BANK', 'OFF', 'ON', 'TOGGLE', 'MOMENTARY', 'TRIGGER', 'CH', 'MIN', 'MAX', 'NOWRAP',
    '+', '+1', '-1', 'UP', 'DOWN', 'LONG', '0', '1', '2', '4', '5', '7', '16', '17', '80', '127', '128', 'CH2', 'CH16', 'X'];
const random = [];
for (let i = 0; i < 700; i++) {
    const head = ['FS1', 'FS3', 'FS6', 'FS2 LONG', 'EXP1', 'EXP2'][rnd(6)];
    const n = 1 + rnd(12);
    const toks = [];
    for (let j = 0; j < n; j++) toks.push(vocab[rnd(vocab.length)]);
    if (rnd(3) === 0) { toks[0] = ['CC', 'PC', 'NOTE', 'BANK'][rnd(4)]; toks[1] = String(rnd(130)); }
    random.push(head + ' = ' + toks.join(' '));
}

const lines = [...manual, ...random].map(line => ({ line, out: sendFile([line]) }));

// --- Archivos: ejemplos del firmware y archivos aleatorios con bancos ---
const files = [];
for (const f of readdirSync(join(here, 'fixtures')).filter(f => f.endsWith('.txt'))) {
    const text = readFileSync(join(here, 'fixtures', f), 'utf8');
    files.push({ name: f, text, out: sendFile(text.split(/\r?\n/).filter((l, i, a) => !(i === a.length - 1 && l === ''))) });
}
const okLines = manual.filter((l, i) => lines[i].out.show && /^FS/.test(l));
for (let i = 0; i < 60; i++) {
    const out = ['CHANNEL = ' + (1 + rnd(16)), 'LONGTIME = ' + (200 + rnd(2801))];
    const nb = rnd(5);
    for (let j = 0; j < 4; j++) out.push(okLines[rnd(okLines.length)]);
    for (let b = 0; b < nb; b++) {
        out.push('BANK ' + (1 + rnd(4)));
        for (let j = 0; j < rnd(6); j++) out.push(okLines[rnd(okLines.length)]);
    }
    const text = out.join('\n') + '\n';
    files.push({ name: 'random' + i, text, out: sendFile(out) });
}

writeFileSync(join(here, 'fixtures', 'oracle.json'), JSON.stringify({ lines, files }, null, 0) + '\n');
console.log(`${lines.length} lines, ${files.length} files`);
