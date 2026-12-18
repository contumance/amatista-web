/* =========================================
   ESTRATO · formato del config.txt
   Reimplementación en JS del parser y del formateador del firmware
   (amatista-midi: firmware/controlador_midi/config.cpp, console.cpp y la
   semántica de BEGIN ... END). Tiene que dar lo mismo que el firmware:
   tests/estrato/format.test.mjs lo compara con sus archivos de ejemplo y
   con la salida de SHOW del simulador.

   Sin dependencias: funciona en el navegador (window.EstratoFormat) y en
   Node (module.exports).
   ========================================= */
(function (root) {
    'use strict';

    const NUM_SW = 6;
    const NUM_EXP = 2;
    const MAX_MSGS = 4;
    const MAX_BANKS = 4;
    const MAX_TOKENS = 44;
    const LINE_MAX = 160;            // Console::LINE_MAX (bytes)
    const LONG_MS_MIN = 200;
    const LONG_MS_MAX = 3000;
    const LONG_MS_DEFAULT = 500;

    // Tipos de mensaje (mismos nombres que en el firmware, sin el MSG_)
    const CC = 'CC', NOTE = 'NOTE', PC = 'PC', PC_UP = 'PC_UP', PC_DOWN = 'PC_DOWN',
        BANK = 'BANK', BANK_STEP = 'BANK_STEP';

    // ---------------------------------------------------------------
    // Modelo
    // ---------------------------------------------------------------
    // Acción: { mode, rangeMin, rangeMax, wrap, msgs: [{ type, number, channel, on, off }] }
    //   - msgs vacío = OFF (sin función)
    //   - channel 0 = canal global
    //   - BANK: number 0..3 (banco 1..4); BANK_STEP: number 1 = +1, 0 = -1
    function emptyAction() {
        return { mode: 'TOGGLE', rangeMin: 0, rangeMax: 127, wrap: true, msgs: [] };
    }

    function message(type, number) {
        return { type, number: number || 0, channel: 0, on: 127, off: 0 };
    }

    function singleAction(type, number, mode) {
        const a = emptyAction();
        a.msgs.push(message(type, number));
        a.mode = (type === CC || type === NOTE) ? (mode || 'TOGGLE') : 'TOGGLE';
        return a;
    }

    // FS1/FS2: CC 80/81 toggle; FS3/FS4: CC 82/83 momentary; FS5/FS6: PC 0/1. LONG: nada.
    function factoryAction(slot) {
        if (slot < 4) return singleAction(CC, 80 + slot, slot < 2 ? 'TOGGLE' : 'MOMENTARY');
        if (slot < NUM_SW) return singleAction(PC, slot - 4);
        return emptyAction();
    }

    function factoryExp(i) {
        return { enabled: true, channel: 0, cc: i === 0 ? 11 : 7, outMin: 0, outMax: 127, curve: 'LINEAR', invert: false };
    }

    function factoryBank() {
        const b = { sw: [], long: [] };
        for (let i = 0; i < NUM_SW; i++) {
            b.sw.push(factoryAction(i));
            b.long.push(factoryAction(NUM_SW + i));
        }
        return b;
    }

    function factoryConfig() {
        return {
            channel: 1,
            pcReset: false,
            longMs: LONG_MS_DEFAULT,
            exp: [factoryExp(0), factoryExp(1)],
            banks: [factoryBank()],
            activeBank: 0
        };
    }

    function clone(x) { return JSON.parse(JSON.stringify(x)); }

    function hasCcOrNote(a) { return a.msgs.some(m => m.type === CC || m.type === NOTE); }
    function isStep(type) { return type === PC_UP || type === PC_DOWN; }
    function hasStep(a) { return a.msgs.some(m => isStep(m.type)); }
    function bankMsg(a) { return a.msgs.find(m => m.type === BANK || m.type === BANK_STEP) || null; }

    // ---------------------------------------------------------------
    // Tokens
    // ---------------------------------------------------------------
    function isSpace(ch) { return ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n' || ch === '='; }
    function isDigit(ch) { return ch >= '0' && ch <= '9'; }

    // Comentario fuera, mayúsculas (solo a-z, como el firmware), '=' como separador.
    function tokenize(line) {
        const hash = line.indexOf('#');
        if (hash >= 0) line = line.slice(0, hash);
        const tok = [];
        let i = 0;
        while (i < line.length) {
            while (i < line.length && isSpace(line[i])) i++;
            if (i >= line.length) break;
            let t = '';
            while (i < line.length && !isSpace(line[i])) {
                const ch = line[i];
                t += (ch >= 'a' && ch <= 'z') ? ch.toUpperCase() : ch;
                i++;
            }
            tok.push(t);
            if (tok.length > MAX_TOKENS) break;
        }
        return tok;
    }

    function toNumber(s) {
        if (!s) return null;
        let v = 0;
        for (const ch of s) {
            if (!isDigit(ch)) return null;
            v = Math.min(v * 10 + (ch.charCodeAt(0) - 48), 65535);
        }
        return v;
    }

    // Resultados (mismos que cfg::Result). Los WARN no impiden guardar.
    const R = {
        OK: 'OK', EMPTY: 'EMPTY',
        WARN_MODE_IGNORED: 'WARN_MODE_IGNORED', WARN_KNOB_OBSOLETE: 'WARN_KNOB_OBSOLETE',
        ERR_BAD_RANGE: 'ERR_BAD_RANGE', ERR_UNKNOWN_KEY: 'ERR_UNKNOWN_KEY', ERR_BAD_TYPE: 'ERR_BAD_TYPE',
        ERR_EXP_NOT_CC: 'ERR_EXP_NOT_CC', ERR_MISSING_NUMBER: 'ERR_MISSING_NUMBER',
        ERR_NOT_A_NUMBER: 'ERR_NOT_A_NUMBER', ERR_OUT_OF_RANGE: 'ERR_OUT_OF_RANGE',
        ERR_MISSING_VALUE: 'ERR_MISSING_VALUE', ERR_UNKNOWN_OPTION: 'ERR_UNKNOWN_OPTION',
        ERR_BAD_CURVE: 'ERR_BAD_CURVE', ERR_BAD_ONOFF: 'ERR_BAD_ONOFF', ERR_TOO_MANY_MSGS: 'ERR_TOO_MANY_MSGS',
        ERR_TWO_STEPS: 'ERR_TWO_STEPS', ERR_MODE_CONFLICT: 'ERR_MODE_CONFLICT', ERR_OFF_ALONE: 'ERR_OFF_ALONE',
        ERR_TWO_BANKS: 'ERR_TWO_BANKS', ERR_BANK_SECTION: 'ERR_BANK_SECTION',
        ERR_LINE_TOO_LONG: 'ERR_LINE_TOO_LONG'
    };
    function isError(r) { return r.startsWith('ERR'); }

    // Textos del firmware (los que responde la consola)
    const FIRMWARE_TEXT = {
        WARN_MODE_IGNORED: 'TOGGLE/MOMENTARY/TRIGGER only affect CC and NOTE',
        ERR_BAD_RANGE: 'MIN is greater than MAX',
        WARN_KNOB_OBSOLETE: 'KNOB no longer exists (use EXP2): line ignored',
        ERR_UNKNOWN_KEY: 'unknown control (expected CHANNEL, PCRESET, LONGTIME, BANK, FS1-FS6, EXP1-EXP2)',
        ERR_BAD_TYPE: 'expected CC, PC, NOTE, BANK or OFF',
        ERR_EXP_NOT_CC: 'expression pedals only send CC (EXPn = CC <number>)',
        ERR_MISSING_NUMBER: 'missing number',
        ERR_NOT_A_NUMBER: 'not a number',
        ERR_OUT_OF_RANGE: 'out of range (values 0-127, CH 1-16, BANK 1-4, LONGTIME 200-3000)',
        ERR_MISSING_VALUE: 'option without value',
        ERR_UNKNOWN_OPTION: 'unknown option',
        ERR_BAD_CURVE: 'expected LINEAR, SOFT or HARD',
        ERR_BAD_ONOFF: 'expected ON or OFF',
        ERR_TOO_MANY_MSGS: 'at most 4 messages per action',
        ERR_TWO_STEPS: 'only one PC +1/-1 per action',
        ERR_MODE_CONFLICT: 'one action has a single mode (TOGGLE, MOMENTARY or TRIGGER)',
        ERR_OFF_ALONE: 'OFF cannot be combined with other messages',
        ERR_TWO_BANKS: 'only one BANK per action',
        ERR_BANK_SECTION: 'BANK n only in a file (use the tool)',
        ERR_LINE_TOO_LONG: 'line too long'
    };

    class Cursor {
        constructor(tok) { this.tok = tok; this.i = 1; this.bad = null; }
        more() { return this.i < this.tok.length; }
        peek() { return this.i < this.tok.length ? this.tok[this.i] : null; }
        next() { return this.i < this.tok.length ? this.tok[this.i++] : null; }
        // { r, v }: número en [lo, hi]; si falta, `missing`.
        number(lo, hi, missing) {
            const t = this.next();
            if (t === null) return { r: missing };
            const v = toNumber(t);
            if (v === null) { this.bad = t; return { r: R.ERR_NOT_A_NUMBER }; }
            if (v < lo || v > hi) { this.bad = t; return { r: R.ERR_OUT_OF_RANGE }; }
            return { r: R.OK, v };
        }
    }

    function isChannelToken(t) { return t[0] === 'C' && t[1] === 'H' && (t.length === 2 || isDigit(t[2])); }

    // "CH 2" o "CH2". El token "CH..." ya está consumido.
    function parseChannel(k, t) {
        if (t.length > 2) {
            const v = toNumber(t.slice(2));
            if (v === null) { k.bad = t; return { r: R.ERR_UNKNOWN_OPTION }; }
            if (v < 1 || v > 16) { k.bad = t; return { r: R.ERR_OUT_OF_RANGE }; }
            return { r: R.OK, v };
        }
        const n = k.number(1, 16, R.ERR_MISSING_VALUE);
        if (n.r !== R.OK && !k.bad) k.bad = t;
        return n;
    }

    // "FS3" -> 3; "EXP" -> 1 si allowBare. 0 si no coincide.
    function indexAfter(t, prefix, max, allowBare) {
        if (!t.startsWith(prefix)) return 0;
        const rest = t.slice(prefix.length);
        if (rest === '') return allowBare ? 1 : 0;
        if (rest.length !== 1 || rest < '1' || rest > String(max)) return 0;
        return Number(rest);
    }

    const MODES = ['TOGGLE', 'MOMENTARY', 'TRIGGER'];

    function parseAction(k) {
        const a = emptyAction();
        let modeSet = false, mode = 'TOGGLE';
        const fail = (r) => ({ r, a });

        for (;;) {
            let t = k.next();
            if (t === null || t === '+') { k.bad = t; return fail(R.ERR_BAD_TYPE); }

            if (t === 'OFF' && a.msgs.length === 0) {
                if (k.more()) { k.bad = k.next(); return fail(k.bad === '+' ? R.ERR_OFF_ALONE : R.ERR_UNKNOWN_OPTION); }
                return { r: R.OK, a };
            }
            if (a.msgs.length === MAX_MSGS) { k.bad = t; return fail(R.ERR_TOO_MANY_MSGS); }

            let type;
            if (t === 'CC') type = CC;
            else if (t === 'PC') type = PC;
            else if (t === 'NOTE') type = NOTE;
            else if (t === 'BANK') type = BANK;
            else { k.bad = t; return fail(t === 'OFF' ? R.ERR_OFF_ALONE : R.ERR_BAD_TYPE); }

            let v = 0;
            const pc = type === PC, bank = type === BANK;
            const u = k.peek();
            if ((pc || bank) && u !== null && (u === '+1' || u === 'UP')) {
                k.next();
                type = pc ? PC_UP : BANK_STEP;
                v = 1;
            } else if ((pc || bank) && u !== null && (u === '-1' || u === 'DOWN')) {
                k.next();
                type = pc ? PC_DOWN : BANK_STEP;
                v = 0;
            } else if (bank) {
                const n = k.number(1, MAX_BANKS, R.ERR_MISSING_NUMBER);
                if (n.r !== R.OK) return fail(n.r);
                v = n.v - 1;
            } else {
                const n = k.number(0, 127, R.ERR_MISSING_NUMBER);
                if (n.r !== R.OK) return fail(n.r);
                v = n.v;
            }
            if (isStep(type)) v = 0;
            if (isStep(type) && hasStep(a)) { k.bad = t; return fail(R.ERR_TWO_STEPS); }
            if (bank && bankMsg(a)) { k.bad = t; return fail(R.ERR_TWO_BANKS); }
            const m = message(type, v);
            a.msgs.push(m);

            while (k.more() && k.peek() !== '+') {
                t = k.next();
                if (MODES.includes(t)) {
                    if (modeSet && t !== mode) { k.bad = t; return fail(R.ERR_MODE_CONFLICT); }
                    modeSet = true;
                    mode = t;
                } else if (isStep(m.type) && (t === 'MIN' || t === 'MAX')) {
                    const n = k.number(0, 127, R.ERR_MISSING_VALUE);
                    if (n.r !== R.OK) { if (!k.bad) k.bad = t; return fail(n.r); }
                    if (t === 'MIN') a.rangeMin = n.v; else a.rangeMax = n.v;
                } else if (isStep(m.type) && t === 'NOWRAP') {
                    a.wrap = false;
                } else if (!bank && isChannelToken(t)) {
                    const n = parseChannel(k, t);
                    if (n.r !== R.OK) return fail(n.r);
                    m.channel = n.v;
                } else if (!bank && (t === 'ON' || t === 'OFF')) {
                    const n = k.number(0, 127, R.ERR_MISSING_VALUE);
                    if (n.r !== R.OK) { if (!k.bad) k.bad = t; return fail(n.r); }
                    if (t === 'ON') m.on = n.v; else m.off = n.v;
                } else {
                    k.bad = t;
                    return fail(R.ERR_UNKNOWN_OPTION);
                }
            }
            if (!k.more()) break;
            k.next();  // "+": sigue otro mensaje
        }

        if (hasStep(a) && a.rangeMin > a.rangeMax) return fail(R.ERR_BAD_RANGE);
        if (hasCcOrNote(a)) { a.mode = mode; return { r: R.OK, a }; }
        return { r: modeSet ? R.WARN_MODE_IGNORED : R.OK, a };
    }

    function parseExp(k) {
        const e = { enabled: false, channel: 0, cc: 0, outMin: 0, outMax: 0, curve: 'LINEAR', invert: false };
        const t0 = k.next();
        if (t0 === null) return { r: R.ERR_EXP_NOT_CC, e };
        if (t0 === 'OFF' && !k.more()) return { r: R.OK, e, offOnly: true };
        if (t0 !== 'CC') { k.bad = t0; return { r: R.ERR_EXP_NOT_CC, e }; }
        const n = k.number(0, 127, R.ERR_MISSING_NUMBER);
        if (n.r !== R.OK) return { r: n.r, e };
        Object.assign(e, { cc: n.v, enabled: true, outMax: 127 });

        while (k.more()) {
            const t = k.next();
            if (isChannelToken(t)) {
                const c = parseChannel(k, t);
                if (c.r !== R.OK) return { r: c.r, e };
                e.channel = c.v;
            } else if (t === 'MIN' || t === 'MAX') {
                const m = k.number(0, 127, R.ERR_MISSING_VALUE);
                if (m.r !== R.OK) { if (!k.bad) k.bad = t; return { r: m.r, e }; }
                if (t === 'MIN') e.outMin = m.v; else e.outMax = m.v;
            } else if (t === 'CURVE') {
                const c = k.next();
                if (c === null) { k.bad = t; return { r: R.ERR_MISSING_VALUE, e }; }
                if (c === 'LINEAR' || c === 'SOFT' || c === 'HARD') e.curve = c;
                else { k.bad = c; return { r: R.ERR_BAD_CURVE, e }; }
            } else if (t === 'INVERT') {
                e.invert = true;
            } else if (t === 'OFF') {
                e.enabled = false;
            } else {
                k.bad = t;
                return { r: R.ERR_UNKNOWN_OPTION, e };
            }
        }
        return { r: R.OK, e };
    }

    // Una línea. Devuelve { result, bad, key, index, isLong, value, action, exp, expOff }.
    // key: null (vacía o error), 'CHANNEL', 'PCRESET', 'LONGTIME', 'SWITCH', 'EXP', 'BANK'.
    function parseLine(line) {
        const out = { result: R.OK, bad: null, key: null, index: 0, isLong: false, value: 0, action: null, exp: null, expOff: false };
        if (utf8Length(line) > LINE_MAX) { out.result = R.ERR_LINE_TOO_LONG; return out; }
        const tok = tokenize(line);
        if (tok.length === 0) { out.result = R.EMPTY; return out; }

        const k = new Cursor(tok.slice(0, MAX_TOKENS));
        const key = tok[0];
        let r, idx;

        if (tok.length > MAX_TOKENS) {
            r = R.ERR_UNKNOWN_OPTION;
            k.bad = tok[MAX_TOKENS - 1];
        } else if (key === 'CHANNEL' || key === 'LONGTIME' || key === 'BANK') {
            const n = key === 'CHANNEL' ? k.number(1, 16, R.ERR_MISSING_NUMBER)
                : key === 'BANK' ? k.number(1, MAX_BANKS, R.ERR_MISSING_NUMBER)
                    : k.number(LONG_MS_MIN, LONG_MS_MAX, R.ERR_MISSING_NUMBER);
            r = n.r;
            if (r === R.OK && k.more()) { k.bad = k.next(); r = R.ERR_UNKNOWN_OPTION; }
            out.key = key;
            out.value = n.v || 0;
            out.index = key === 'BANK' ? (n.v || 1) - 1 : 0;
        } else if (key === 'PCRESET') {
            const t = k.next();
            out.key = 'PCRESET';
            if (t === null) r = R.ERR_BAD_ONOFF;
            else if (k.more()) { k.bad = k.next(); r = R.ERR_UNKNOWN_OPTION; }
            else if (t === 'ON') { out.value = 1; r = R.OK; }
            else if (t === 'OFF') { out.value = 0; r = R.OK; }
            else { k.bad = t; r = R.ERR_BAD_ONOFF; }
        } else if ((idx = indexAfter(key, 'FS', NUM_SW, false)) !== 0) {
            out.isLong = k.peek() === 'LONG';
            if (out.isLong) k.next();
            out.key = 'SWITCH';
            out.index = idx - 1;
            const p = parseAction(k);
            r = p.r;
            out.action = p.a;
        } else if ((idx = indexAfter(key, 'EXP', NUM_EXP, true)) !== 0) {
            out.key = 'EXP';
            out.index = idx - 1;
            const p = parseExp(k);
            r = p.r;
            out.exp = p.e;
            out.expOff = !!p.offOnly;
        } else if (key === 'KNOB') {
            r = R.WARN_KNOB_OBSOLETE;
        } else {
            k.bad = key;
            r = R.ERR_UNKNOWN_KEY;
        }

        if (isError(r) || r === R.WARN_KNOB_OBSOLETE) out.key = null;
        out.result = r;
        out.bad = k.bad;
        return out;
    }

    function utf8Length(s) {
        let n = 0;
        for (const ch of s) {
            const c = ch.codePointAt(0);
            n += c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4;
        }
        return n;
    }

    // Igual que str.splitlines() de la herramienta: \r\n, \r o \n; sin la última vacía.
    function splitLines(text) {
        const lines = text.split(/\r\n|\r|\n/);
        if (lines.length && lines[lines.length - 1] === '') lines.pop();
        return lines;
    }

    // Comentario de una línea FS (se usa como nombre del switch).
    function trailingComment(line) {
        const hash = line.indexOf('#');
        return hash >= 0 ? line.slice(hash + 1).trim() : '';
    }

    // ---------------------------------------------------------------
    // Archivo completo: lo que quedaría guardado tras CHECK + BEGIN ... END
    // ---------------------------------------------------------------
    // Devuelve { config, errors, warnings, labels, lines }.
    //   errors/warnings: [{ line (1..n), result, bad, firmware }]
    //   labels: labels[bank][slot] = comentario de la línea (si lo hay)
    function parseFile(text) {
        const lines = splitLines(text);
        const cfg = factoryConfig();
        cfg.banks = [];
        for (let b = 0; b < MAX_BANKS; b++) cfg.banks.push(factoryBank());
        const set = [0, 0, 0, 0];
        const labels = [[], [], [], []];
        const errors = [], warnings = [];
        let section = -1;   // -1 = comunes
        let lastBank = 0;

        lines.forEach((line, i) => {
            const p = parseLine(line);
            if (p.result === R.EMPTY) return;
            const entry = { line: i + 1, result: p.result, bad: p.bad, firmware: FIRMWARE_TEXT[p.result] || '?' };
            if (isError(p.result)) { errors.push(entry); return; }
            if (p.result !== R.OK) warnings.push(entry);

            switch (p.key) {
                case 'BANK':
                    section = p.index;
                    if (p.index > lastBank) lastBank = p.index;
                    break;
                case 'CHANNEL': cfg.channel = p.value; break;
                case 'PCRESET': cfg.pcReset = !!p.value; break;
                case 'LONGTIME': cfg.longMs = p.value; break;
                case 'EXP':
                    if (p.expOff) cfg.exp[p.index].enabled = false;
                    else cfg.exp[p.index] = p.exp;
                    break;
                case 'SWITCH': {
                    const slot = p.index + (p.isLong ? NUM_SW : 0);
                    const label = p.isLong ? '' : trailingComment(line);
                    for (let b = 0; b < MAX_BANKS; b++) {
                        if (section !== -1 && section !== b) continue;
                        cfg.banks[b][p.isLong ? 'long' : 'sw'][p.index] = clone(p.action);
                        set[b] |= 1 << slot;
                        if (!p.isLong) labels[b][p.index] = label;
                    }
                    break;
                }
                default: break;
            }
        });

        // Lo que un banco no definió vuelve a fábrica; los bancos de más, también.
        for (let b = 0; b < MAX_BANKS; b++) {
            for (let slot = 0; slot < 2 * NUM_SW; slot++) {
                if (b <= lastBank && (set[b] >> slot) & 1) continue;
                const isLong = slot >= NUM_SW;
                cfg.banks[b][isLong ? 'long' : 'sw'][slot % NUM_SW] = factoryAction(slot);
                if (!isLong) labels[b][slot] = '';
            }
        }
        cfg.banks = cfg.banks.slice(0, lastBank + 1);
        return { config: cfg, errors, warnings, labels: labels.slice(0, lastBank + 1), lines };
    }

    // ---------------------------------------------------------------
    // Formato (como SHOW)
    // ---------------------------------------------------------------
    function formatAction(a) {
        if (!a.msgs.length) return 'OFF';
        let modeDone = false;
        return a.msgs.map(m => {
            let s;
            switch (m.type) {
                case CC: s = 'CC ' + m.number; break;
                case NOTE: s = 'NOTE ' + m.number; break;
                case PC: s = 'PC ' + m.number; break;
                case PC_UP: s = 'PC +1'; break;
                case PC_DOWN: s = 'PC -1'; break;
                case BANK: return 'BANK ' + (m.number + 1);
                case BANK_STEP: return m.number ? 'BANK +1' : 'BANK -1';
                default: return '?';
            }
            const ccNote = m.type === CC || m.type === NOTE;
            if (ccNote && !modeDone) { modeDone = true; s += ' ' + a.mode; }
            if (isStep(m.type)) {
                if (a.rangeMin !== 0) s += ' MIN ' + a.rangeMin;
                if (a.rangeMax !== 127) s += ' MAX ' + a.rangeMax;
                if (!a.wrap) s += ' NOWRAP';
            }
            if (m.channel) s += ' CH ' + m.channel;
            if (ccNote && m.on !== 127) s += ' ON ' + m.on;
            if (m.type === CC && m.off !== 0) s += ' OFF ' + m.off;
            return s;
        }).join(' + ');
    }

    function formatSwitch(i, isLong, a) {
        return 'FS' + (i + 1) + (isLong ? ' LONG = ' : ' = ') + formatAction(a);
    }

    function formatExp(i, e) {
        let s = 'EXP' + (i + 1) + ' = CC ' + e.cc;
        if (e.channel) s += ' CH ' + e.channel;
        if (e.outMin !== 0) s += ' MIN ' + e.outMin;
        if (e.outMax !== 127) s += ' MAX ' + e.outMax;
        if (e.curve === 'SOFT') s += ' CURVE SOFT';
        if (e.curve === 'HARD') s += ' CURVE HARD';
        if (e.invert) s += ' INVERT';
        if (!e.enabled) s += ' OFF';
        return s;
    }

    function formatGlobals(cfg) {
        return [
            'CHANNEL = ' + cfg.channel,
            'PCRESET = ' + (cfg.pcReset ? 'ON' : 'OFF'),
            'LONGTIME = ' + cfg.longMs,
            formatExp(0, cfg.exp[0]),
            formatExp(1, cfg.exp[1])
        ];
    }

    // Las mismas líneas que SHOW (sin la cabecera ni el "OK").
    function formatShow(cfg, opts) {
        const active = opts && opts.markActive;
        const out = formatGlobals(cfg);
        cfg.banks.forEach((bank, b) => {
            if (cfg.banks.length > 1) {
                out.push('');
                out.push('BANK ' + (b + 1) + (active && b === cfg.activeBank ? '   # active' : ''));
            }
            for (let i = 0; i < NUM_SW; i++) out.push(formatSwitch(i, false, bank.sw[i]));
            for (let i = 0; i < NUM_SW; i++) if (bank.long[i].msgs.length) out.push(formatSwitch(i, true, bank.long[i]));
        });
        return out;
    }

    function sameAction(a, b) { return formatAction(a) === formatAction(b); }

    // Archivo para guardar o enviar. Con opts.common[slot] = true, ese slot se
    // escribe una vez antes del primer BANK (vale para todos los bancos).
    // opts.labels[bank][i] se agrega como comentario; opts.header, una cabecera.
    // Para enviar al controlador: sin labels ni header (límite de 160 bytes).
    function formatFile(cfg, opts) {
        opts = opts || {};
        const common = opts.common || [];
        const labels = opts.labels || [];
        const multi = cfg.banks.length > 1;
        const out = [];
        const withLabel = (line, b, i) => {
            const l = labels[b] && labels[b][i] ? String(labels[b][i]).replace(/[\r\n#]/g, ' ').trim() : '';
            return l ? (line.length < 36 ? line + ' '.repeat(36 - line.length) : line + '   ') + '# ' + l : line;
        };
        if (opts.header) opts.header.forEach(h => out.push('# ' + h));
        out.push(...formatGlobals(cfg));

        const isCommon = (slot) => multi && !!common[slot] &&
            cfg.banks.every(bk => sameAction(slotOf(bk, slot), slotOf(cfg.banks[0], slot)));

        const commonLines = [];
        for (let slot = 0; slot < 2 * NUM_SW; slot++) {
            if (!isCommon(slot)) continue;
            const isLong = slot >= NUM_SW, i = slot % NUM_SW;
            const a = slotOf(cfg.banks[0], slot);
            if (isLong && !a.msgs.length) continue;
            commonLines.push(isLong ? formatSwitch(i, true, a) : withLabel(formatSwitch(i, false, a), 0, i));
        }
        if (commonLines.length) {
            out.push('');
            if (opts.header) out.push(opts.commonComment ? '# ' + opts.commonComment : '# common');
            out.push(...commonLines);
        }

        cfg.banks.forEach((bank, b) => {
            if (multi) {
                out.push('');
                out.push('BANK ' + (b + 1) + (opts.bankNames && opts.bankNames[b] ? '   # ' + opts.bankNames[b] : ''));
            } else {
                out.push('');
            }
            for (let slot = 0; slot < 2 * NUM_SW; slot++) {
                if (isCommon(slot)) continue;
                const isLong = slot >= NUM_SW, i = slot % NUM_SW;
                const a = slotOf(bank, slot);
                if (isLong && !a.msgs.length) continue;
                out.push(isLong ? formatSwitch(i, true, a) : withLabel(formatSwitch(i, false, a), b, i));
            }
        });
        return out;
    }

    function slotOf(bank, slot) { return slot < NUM_SW ? bank.sw[slot] : bank.long[slot - NUM_SW]; }

    // ---------------------------------------------------------------
    // Salida de SHOW -> config (más el banco activo)
    // ---------------------------------------------------------------
    function parseShow(lines) {
        let active = 0;
        lines.forEach(l => {
            const m = /^BANK\s+(\d)\s+#\s*active/i.exec(l.trim());
            if (m) active = Number(m[1]) - 1;
        });
        const body = lines.filter(l => !/^(OK|ERR|WARN)/.test(l));
        const p = parseFile(body.join('\n'));
        p.config.activeBank = Math.min(active, p.config.banks.length - 1);
        return p;
    }

    const api = {
        NUM_SW, NUM_EXP, MAX_MSGS, MAX_BANKS, LINE_MAX, LONG_MS_MIN, LONG_MS_MAX,
        TYPES: { CC, NOTE, PC, PC_UP, PC_DOWN, BANK, BANK_STEP },
        RESULTS: R, FIRMWARE_TEXT, isError,
        emptyAction, message, factoryAction, factoryExp, factoryBank, factoryConfig, clone,
        hasCcOrNote, hasStep, bankMsg, isStep,
        tokenize, parseLine, parseFile, parseShow, splitLines, utf8Length,
        formatAction, formatSwitch, formatExp, formatGlobals, formatShow, formatFile, sameAction, slotOf
    };

    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else root.EstratoFormat = api;
})(typeof window !== 'undefined' ? window : globalThis);
