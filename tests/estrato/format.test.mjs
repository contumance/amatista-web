// Tests del formato del config.txt en JS contra las respuestas del firmware real
// (fixtures/oracle.json, ver make_fixtures.mjs).   node tests/estrato/format.test.mjs
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const F = createRequire(import.meta.url)('../../estrato-config-format.js');
const oracle = JSON.parse(readFileSync(join(here, 'fixtures', 'oracle.json'), 'utf8'));

let checks = 0, failures = 0;
function eq(actual, expected, what) {
    checks++;
    const a = JSON.stringify(actual), e = JSON.stringify(expected);
    if (a !== e) {
        failures++;
        if (failures <= 25) console.log(`FAIL ${what}\n  expected: ${e}\n  actual:   ${a}`);
    }
}

// Lo que respondería la consola en CHECK ... END, a partir de parseFile.
function checkReply(lines) {
    const p = F.parseFile(lines.join('\n') + '\n');
    const out = ['OK checking: send the lines, then END'];
    const all = [...p.errors.map(e => ['ERR', e]), ...p.warnings.map(w => ['WARN', w])]
        .sort((x, y) => x[1].line - y[1].line);
    for (const [kind, e] of all) {
        out.push(`${kind} line ${e.line}: ${e.firmware}` + (e.bad !== null && e.bad !== undefined ? ` '${e.bad}'` : ''));
    }
    if (p.errors.length) out.push(`ERR ${p.errors.length} error(s): nothing changed`);
    else out.push(`OK checked (${p.lines.length} lines, ${p.warnings.length} warning(s))`);
    return { p, out };
}

function compare(name, lines, expected) {
    const { p, out } = checkReply(lines);
    eq(out, expected.check, `${name}: CHECK`);
    if (!expected.show) return;
    eq(`OK saved (${p.lines.length} lines, ${p.warnings.length} warning(s))`, expected.saved, `${name}: BEGIN`);
    eq(F.formatShow(p.config, { markActive: true }), expected.show, `${name}: SHOW`);

    // SHOW -> modelo -> SHOW
    const back = F.parseShow(expected.show);
    eq(back.errors.length, 0, `${name}: SHOW sin errores`);
    eq(F.formatShow(back.config), F.formatShow(p.config), `${name}: SHOW ida y vuelta`);

    // Archivo generado (con comunes y nombres) -> mismo resultado
    const common = [];
    for (let s = 0; s < 12; s++) common[s] = p.config.banks.every(b => F.sameAction(F.slotOf(b, s), F.slotOf(p.config.banks[0], s)));
    const labels = p.config.banks.map((b, i) => b.sw.map((_, j) => `Efecto ${i}${j} #x`));
    const file = F.formatFile(p.config, { common, labels, header: ['test'] });
    const again = F.parseFile(file.join('\n'));
    eq(again.errors.length, 0, `${name}: archivo generado sin errores`);
    eq(F.formatShow(again.config), F.formatShow(p.config), `${name}: archivo generado`);
    eq(again.labels[0][0], 'Efecto 00  x', `${name}: nombre del switch`);
    const plain = F.formatFile(p.config, { common });
    eq(plain.every(l => F.utf8Length(l) <= F.LINE_MAX && !l.includes('#')), true, `${name}: para enviar, sin comentarios`);
    eq(F.formatShow(F.parseFile(plain.join('\n')).config), F.formatShow(p.config), `${name}: archivo para enviar`);
}

oracle.lines.forEach((c, i) => compare(`line ${i} «${c.line}»`, [c.line], c.out));
oracle.files.forEach(f => compare(`file ${f.name}`, F.splitLines(f.text), f.out));

// Casos puntuales del modelo
const fab = F.factoryConfig();
eq(F.formatShow(fab), F.formatShow(F.parseFile(readFileSync(join(here, 'fixtures', 'fabrica.txt'), 'utf8')).config), 'fábrica = fabrica.txt');
const banks = F.parseFile(readFileSync(join(here, 'fixtures', 'ejemplo_bancos.txt'), 'utf8'));
eq(banks.config.banks.length, 3, 'ejemplo_bancos: 3 bancos');
eq(banks.labels[1][3], 'dispara un sample', 'ejemplo_bancos: nombre FS4 banco 2');
eq(F.parseShow(['BANK 1', 'FS1 = CC 3', 'BANK 2   # active', 'FS1 = CC 4', 'OK']).config.activeBank, 1, 'banco activo');

console.log(`${checks} checks, ${failures} failures`);
process.exit(failures ? 1 : 0);
