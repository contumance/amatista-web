# Tests del configurador de ESTRATO

- `node tests/estrato/format.test.mjs`: el formato del `config.txt` en JS
  (`estrato-config-format.js`) contra las respuestas del firmware real guardadas en
  `fixtures/oracle.json` (errores, avisos, `OK checked/saved` y `SHOW`). No necesita nada más.
- `node tests/estrato/make_fixtures.mjs <oráculo>`: regenera `oracle.json` con la consola del
  firmware (repo `amatista-midi`); ver el comentario del archivo. Hacerlo cuando cambie el formato.
- `node tests/estrato/e2e.mjs <sim_device> [carpeta]`: abre la página con Playwright, con un
  `navigator.serial` falso conectado al simulador del controlador
  (`make -C amatista-midi/tests build/sim_device`), arma 3 bancos, guarda y vuelve a leer.

Los `.txt` de `fixtures/` son copias de `amatista-midi/config/`.
- `node tests/estrato/monitor.test.mjs`: modo «Probar», deducción del switch a partir del MIDI
  (`estrato-config-monitor.js`).
- `node tests/estrato/testmode.e2e.mjs [carpeta]`: la pestaña «Probar» en el navegador con un Web MIDI
  falso (no necesita la placa).
- `node tests/estrato/edit.e2e.mjs [carpeta]`: la pestaña «Editar» en el navegador (textos de la pedalera,
  LEDs, botones de un toque, aviso de CC repetido, gráfico del pedal con la cuenta del firmware,
  resumen, segundos, barra de guardar y la fila del celular a 320 y 390 px). No necesita la placa.
