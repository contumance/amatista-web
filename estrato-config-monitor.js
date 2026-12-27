/* =========================================
   ESTRATO · modo prueba: qué switch envió cada mensaje MIDI
   El MIDI no dice qué footswitch se pisó: se deduce cruzando el mensaje con
   la configuración (la que está en pantalla). Imita los LEDs del firmware
   (amatista-midi: switches.cpp) a partir de lo que se recibe.

   Sin dependencias: navegador (window.EstratoMonitor) y Node (module.exports).
   ========================================= */
(function (root) {
    'use strict';

    const NUM_SW = 6;

    // Bytes MIDI -> { type: 'CC' | 'NOTE_ON' | 'NOTE_OFF' | 'PC', channel 1..16, number, value }
    // null para lo demás (clock, sysex, etc.)
    function decode(bytes) {
        if (!bytes || bytes.length < 2) return null;
        const status = bytes[0], kind = status & 0xF0, channel = (status & 0x0F) + 1;
        const d1 = bytes[1] & 0x7F, d2 = bytes.length > 2 ? bytes[2] & 0x7F : 0;
        switch (kind) {
            case 0xB0: return bytes.length > 2 ? { type: 'CC', channel, number: d1, value: d2 } : null;
            case 0xC0: return { type: 'PC', channel, number: d1, value: 0 };
            case 0x90: return bytes.length > 2 ? { type: d2 ? 'NOTE_ON' : 'NOTE_OFF', channel, number: d1, value: d2 } : null;
            case 0x80: return bytes.length > 2 ? { type: 'NOTE_OFF', channel, number: d1, value: d2 } : null;
            default: return null;
        }
    }

    function chOf(cfg, m) { return m.channel || cfg.channel; }

    // Coincidencias de un mensaje en un banco.
    //   hits: [{ index (switch 0..5), long, role: 'on' | 'off' | 'step', exact }]
    function matchBank(cfg, bank, msg) {
        const hits = [];
        for (let slot = 0; slot < 2 * NUM_SW; slot++) {
            const long = slot >= NUM_SW, index = slot % NUM_SW;
            const a = long ? bank.long[index] : bank.sw[index];
            for (const m of a.msgs) {
                if (chOf(cfg, m) !== msg.channel && m.type !== 'BANK' && m.type !== 'BANK_STEP') continue;
                let role = null, exact = true;
                if (msg.type === 'CC' && m.type === 'CC' && m.number === msg.number) {
                    if (msg.value === m.on) role = 'on';
                    else if (msg.value === m.off && a.mode !== 'TRIGGER') role = 'off';
                } else if (msg.type === 'NOTE_ON' && m.type === 'NOTE' && m.number === msg.number) {
                    role = 'on';
                    exact = msg.value === (m.on || 127);
                } else if (msg.type === 'NOTE_OFF' && m.type === 'NOTE' && m.number === msg.number) {
                    role = 'off';
                } else if (msg.type === 'PC' && m.type === 'PC' && m.number === msg.number) {
                    role = 'on';
                } else if (msg.type === 'PC' && (m.type === 'PC_UP' || m.type === 'PC_DOWN') &&
                    msg.number >= a.rangeMin && msg.number <= a.rangeMax) {
                    role = 'step';
                    exact = false;   // cualquier programa del rango puede venir de aquí
                }
                if (role) { hits.push({ index, long, role, exact }); break; }
            }
        }
        return hits;
    }

    // Pedales de expresión que envían ese CC.
    function matchExp(cfg, msg) {
        if (msg.type !== 'CC') return [];
        const out = [];
        cfg.exp.forEach((e, i) => {
            if (e.enabled && e.cc === msg.number && (e.channel || cfg.channel) === msg.channel) out.push(i);
        });
        return out;
    }

    // Dónde está un mensaje: primero en `preferBank`; si ahí no hay coincidencia exacta
    // y sí en un solo banco distinto, ese (el usuario cambió de banco con el pie).
    // Devuelve { bank, hits, exp, bankGuessed }
    function locate(cfg, msg, preferBank) {
        const exp = matchExp(cfg, msg);
        if (exp.length) return { bank: preferBank, hits: [], exp, bankGuessed: false };
        const here = matchBank(cfg, cfg.banks[preferBank], msg);
        if (here.some(h => h.exact)) return { bank: preferBank, hits: here, exp: [], bankGuessed: false };
        const others = [];
        cfg.banks.forEach((b, i) => {
            if (i === preferBank) return;
            const hits = matchBank(cfg, b, msg);
            if (hits.some(h => h.exact)) others.push({ bank: i, hits });
        });
        if (others.length === 1) return { bank: others[0].bank, hits: others[0].hits, exp: [], bankGuessed: true };
        return { bank: preferBank, hits: here, exp: [], bankGuessed: false };
    }


    // PC: LED "radio" de los switches de preset de ese canal y PCRESET (los
    // toggles de ese canal se apagan, menos los de `from`).
    function applyPc(cfg, bank, leds, msg, from) {
        for (let j = 0; j < NUM_SW; j++) {
            const a = bank.sw[j];
            const only = a.msgs.length && a.msgs.every(m => m.type === 'PC' || m.type === 'BANK' || m.type === 'BANK_STEP');
            const pc = a.msgs.find(m => m.type === 'PC');
            if (only && pc && chOf(cfg, pc) === msg.channel) leds[j] = pc.number === msg.number;
            if (cfg.pcReset && !from.has(j) && a.mode === 'TOGGLE' &&
                a.msgs.some(m => (m.type === 'CC' || m.type === 'NOTE') && chOf(cfg, m) === msg.channel)) {
                leds[j] = false;
            }
        }
    }

    // MIDI que la computadora envía al controlador (FW 0.10.0, switches.cpp:
    // remoteState): estado que toma un toggle con ese CC o nota; null si no le toca.
    function remoteState(cfg, a, msg) {
        if (a.mode !== 'TOGGLE') return null;
        if (!a.msgs.some(m => m.type === 'CC' || m.type === 'NOTE')) return null;
        for (const m of a.msgs) {
            if (chOf(cfg, m) !== msg.channel || m.number !== msg.number) continue;
            if (msg.type === 'CC' && m.type === 'CC') {
                const dOn = Math.abs(msg.value - m.on), dOff = Math.abs(msg.value - m.off);
                return dOn === dOff ? null : dOn < dOff;
            }
            if (msg.type === 'NOTE_ON' && m.type === 'NOTE') return true;
            if (msg.type === 'NOTE_OFF' && m.type === 'NOTE') return false;
        }
        return null;
    }

    // ---------------------------------------------------------------
    // Estado del modo prueba
    // ---------------------------------------------------------------
    class Monitor {
        constructor() { this.reset(0); }

        reset(bank) {
            this.bank = bank || 0;
            this.leds = {};          // leds[bank] = [bool x6]
            this.flash = new Array(NUM_SW).fill(0);    // hasta cuándo destella (ms)
            this.lastMsg = {};        // lastMsg[bank][switch]: último mensaje
            this.responded = new Set();
            this.exp = [0, 1].map(() => ({ value: null, min: null, max: null }));
            this.log = [];
            this.count = 0;
        }

        ledsOf(bank) {
            return this.leds[bank] || (this.leds[bank] = new Array(NUM_SW).fill(false));
        }

        // Procesa un mensaje; devuelve la entrada del registro (o null si se ignora).
        handle(cfg, bytes, now) {
            const msg = decode(bytes);
            if (!msg) return null;
            this.count++;
            if (this.bank >= cfg.banks.length) this.bank = 0;
            const where = locate(cfg, msg, this.bank);
            if (where.bankGuessed) this.bank = where.bank;
            const bank = cfg.banks[this.bank];
            const leds = this.ledsOf(this.bank);

            for (const i of where.exp) {
                const e = this.exp[i];
                e.value = msg.value;
                e.min = e.min === null ? msg.value : Math.min(e.min, msg.value);
                e.max = e.max === null ? msg.value : Math.max(e.max, msg.value);
            }

            // Si hay coincidencias exactas, solo esas.
            const hits = where.hits.some(h => h.exact) ? where.hits.filter(h => h.exact) : where.hits;
            for (const h of hits) {
                this.responded.add(h.index);
                (this.lastMsg[this.bank] || (this.lastMsg[this.bank] = []))[h.index] = msg;
                const a = h.long ? bank.long[h.index] : bank.sw[h.index];
                const ccNote = a.msgs.some(m => m.type === 'CC' || m.type === 'NOTE');
                if (h.long || h.role === 'step' || (ccNote && a.mode === 'TRIGGER')) {
                    this.flash[h.index] = now + 400;
                } else if (ccNote) {
                    leds[h.index] = h.role === 'on';
                } else {
                    this.flash[h.index] = now + 400;
                }
            }

            // PC: LED "radio" de los switches de preset de ese canal, y PCRESET.
            if (msg.type === 'PC') applyPc(cfg, bank, leds, msg, new Set(hits.map(h => h.index)));

            const entry = {
                time: now, msg, bank: this.bank, bankGuessed: where.bankGuessed,
                exp: where.exp, hits: hits.map(h => ({ index: h.index, long: h.long, role: h.role, exact: h.exact }))
            };
            // Un pedal envía muchos valores seguidos: se actualiza la misma línea.
            const last = this.log[0];
            if (where.exp.length && last && last.exp.length && last.exp[0] === where.exp[0] &&
                last.msg.number === msg.number && last.msg.channel === msg.channel) {
                last.msg = msg;
                last.time = now;
                last.repeat = (last.repeat || 1) + 1;
                return last;
            }
            this.log.unshift(entry);
            if (this.log.length > 60) this.log.length = 60;
            return entry;
        }


        // Un mensaje enviado AL controlador: los LEDs cambian como en el
        // firmware (toggles de todos los bancos, PC "radio" y PCRESET). No
        // cuenta como respuesta de un switch. Devuelve la entrada del registro.
        applySent(cfg, bytes, now) {
            const msg = decode(bytes);
            if (!msg) return null;
            if (this.bank >= cfg.banks.length) this.bank = 0;
            const hits = [];
            if (msg.type === 'PC') {
                const bank = cfg.banks[this.bank], leds = this.ledsOf(this.bank);
                applyPc(cfg, bank, leds, msg, new Set());
                for (let j = 0; j < NUM_SW; j++) {
                    const pc = bank.sw[j].msgs.find(m => m.type === 'PC');
                    if (pc && pc.number === msg.number && chOf(cfg, pc) === msg.channel) hits.push({ index: j, long: false, role: 'on', exact: true });
                }
            } else {
                cfg.banks.forEach((b, bi) => {
                    for (let i = 0; i < NUM_SW; i++) {
                        const on = remoteState(cfg, b.sw[i], msg);
                        if (on === null) continue;
                        this.ledsOf(bi)[i] = on;
                        if (bi === this.bank) hits.push({ index: i, long: false, role: on ? 'on' : 'off', exact: true });
                    }
                });
            }
            const entry = { time: now, msg, bank: this.bank, bankGuessed: false, exp: [], hits, sent: true };
            this.log.unshift(entry);
            if (this.log.length > 60) this.log.length = 60;
            return entry;
        }

        // ¿El pedal i llegó a los extremos de su rango?
        expRange(cfg, i) {
            const e = this.exp[i], c = cfg.exp[i];
            const lo = Math.min(c.outMin, c.outMax), hi = Math.max(c.outMin, c.outMax);
            return { reachedMin: e.min !== null && e.min <= lo, reachedMax: e.max !== null && e.max >= hi, lo, hi };
        }

        lastOf(bank, i) { return (this.lastMsg[bank] || [])[i] || null; }

        isFlashing(i, now) { return this.flash[i] > now; }
    }

    const api = { decode, matchBank, matchExp, locate, remoteState, Monitor };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else root.EstratoMonitor = api;
})(typeof window !== 'undefined' ? window : globalThis);
