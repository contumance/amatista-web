// Archivo para la sección: estrato (manual de usuario de ESTRATO #01, firmware 0.9)
window.docsTranslations = window.docsTranslations || { es: {}, en: {} };

window.docsTranslations.es.estrato = {
    "title": "ESTRATO #01 · Controlador MIDI",
    "subtitle": "Manual de usuario. Seis footswitches, dos pedales de expresión y hasta cuatro bancos, configurables desde el navegador.",
    "ctaText": "<strong>Configura tu ESTRATO desde el navegador.</strong> Eliges qué hace cada footswitch y lo guardas por USB, sin instalar nada (Chrome o Edge en una computadora).",
    "ctaBtn": "Abrir el configurador",
    "sections": [
        `<div class='plugin-manual' id='estrato-general'>
            <h3>Qué es</h3>
            <p><strong>ESTRATO #01</strong> es un controlador MIDI de pie: cada footswitch envía mensajes MIDI a tu computadora, plugin, ampli o pedalera. Con él puedes prender y apagar efectos, cambiar de preset, tocar notas o samples y mover parámetros con pedales de expresión.</p>
            <ul>
                <li><strong>Sin drivers:</strong> es <em>class compliant</em>. Lo enchufas por USB y aparece como <strong>ESTRATO01</strong> en Windows, macOS, Linux e iPad.</li>
                <li><strong>Recuerda su configuración:</strong> lo que guardes queda en el controlador aunque lo desconectes.</li>
                <li><strong>Sin computadora:</strong> todo lo que sale por USB sale también por la salida <strong>MIDI OUT</strong>. Alimentado con un cargador USB, controla un ampli o una pedalera directamente.</li>
            </ul>

            <h4>Conexiones</h4>
            <table class='estrato-doc-table'>
                <tr><th>USB</th><td>Alimentación y MIDI con la computadora (o el iPad, con adaptador).</td></tr>
                <tr><th>MIDI OUT</th><td>Salida MIDI para equipos externos. Envía lo mismo que el USB.</td></tr>
                <tr><th>EXP1 · EXP2</th><td>Dos entradas para pedales de expresión con cable <strong>TRS</strong> (estéreo). Se pueden enchufar y desenchufar en cualquier momento.</td></tr>
            </table>
        </div>`,

        `<div class='plugin-manual' id='estrato-uso'>
            <h3>Footswitches y LEDs</h3>
            <p>Los seis footswitches están en dos filas: <strong>FS1, FS2 y FS3</strong> arriba y <strong>FS4, FS5 y FS6</strong> abajo. Cada uno tiene su LED. De fábrica: FS1 y FS2 prenden y apagan un efecto, FS3 y FS4 actúan mientras los pisas, y FS5 y FS6 eligen los presets 0 y 1.</p>
            <p>Cada footswitch puede hacer una de estas cosas (o varias a la vez, hasta cuatro mensajes por pisada):</p>
            <table class='estrato-doc-table'>
                <tr><th>Prender / apagar un efecto</th><td>Envía un <strong>CC</strong> (Control Change). Es lo que usas con el <em>MIDI Learn</em> de tu programa o plugin.</td></tr>
                <tr><th>Elegir un preset</th><td>Envía un <strong>PC</strong> (Program Change) a un número fijo de preset.</td></tr>
                <tr><th>Preset siguiente / anterior</th><td>Avanza o retrocede desde el último preset enviado, dentro del rango que elijas (por ejemplo del 0 al 7).</td></tr>
                <tr><th>Tocar una nota</th><td>Para disparar samples, loops o clips.</td></tr>
                <tr><th>Cambiar de banco</th><td>Cambia la función de los seis footswitches (ver «Bancos»). No envía MIDI.</td></tr>
            </table>
            <h4>Cómo responde (CC y notas)</h4>
            <ul>
                <li><strong>Alterna (toggle):</strong> una pisada prende, la siguiente apaga. El LED queda encendido mientras el efecto está activo.</li>
                <li><strong>Mientras lo pisas (momentary):</strong> prende al pisar y apaga al soltar. El LED se enciende mientras lo pisas.</li>
                <li><strong>Un disparo (trigger):</strong> envía siempre lo mismo en cada pisada; el LED da un destello.</li>
            </ul>
            <p>En los switches de preset se enciende el LED del preset actual y se apagan los de los otros presets del mismo canal.</p>
            <p><strong>Los LEDs siguen a tu software</strong> (firmware 0.10.0 o posterior): si la computadora le envía a ESTRATO el mismo CC o Program Change que manda un footswitch, su LED se actualiza aunque el cambio lo hayas hecho con el mouse, y la próxima pisada envía lo opuesto. En Ableton Live, activa <strong>Remote</strong> en la salida ESTRATO01 (Preferencias → Link, Tempo &amp; MIDI).</p>

            <h4>Pisada larga</h4>
            <p>Cada footswitch puede tener una <strong>segunda función al mantenerlo pisado</strong> (medio segundo de fábrica; se puede cambiar entre 0,2 y 3 segundos). Por ejemplo: un toque pasa al preset siguiente y mantenerlo vuelve al primero. Un destello breve del LED confirma la pisada larga. Si un switch no tiene pisada larga, responde al instante.</p>

            <h4>Bancos</h4>
            <p>Puedes tener hasta <strong>4 bancos</strong>; cada uno con sus propias funciones para los seis footswitches. Así, con los mismos seis switches manejas, por ejemplo, los efectos de la canción en el banco 1 y los presets del ampli en el banco 2.</p>
            <ul>
                <li>Para cambiar de banco con el pie, asigna a un footswitch <strong>«Banco siguiente»</strong>, <strong>«Banco anterior»</strong> o <strong>«Ir a un banco»</strong>. Lo habitual es dejarlo <strong>igual en todos los bancos</strong> (por ejemplo FS6 = banco siguiente y, al mantenerlo, volver al banco 1).</li>
                <li>Al cambiar de banco, durante un segundo <strong>parpadea el LED del número de banco</strong> (LED 2 = banco 2).</li>
                <li>Cada banco <strong>recuerda sus efectos prendidos</strong>: al volver, sus LEDs están como los dejaste. Cambiar de banco no envía nada.</li>
                <li>Al encender, ESTRATO arranca en el banco 1. Los pedales de expresión y los ajustes generales son los mismos para todos los bancos.</li>
            </ul>

            <h4>Pedales de expresión</h4>
            <p>Cada entrada envía un CC que sigue al pedal (de fábrica: <strong>EXP1 = CC 11</strong>, expresión/wah; <strong>EXP2 = CC 7</strong>, volumen). Para cada una puedes elegir el número de CC, el rango, la respuesta (pareja, suave o rápida al principio), invertir el sentido o apagarla. Un pedal desenchufado no envía nada.</p>

            <h4>LED de estado</h4>
            <table class='estrato-doc-table'>
                <tr><th>Fijo</th><td>Funcionando y reconocido por la computadora.</td></tr>
                <tr><th>Fijo con un corte cada 2 s</th><td>Funcionando sin USB de datos: el MIDI sale solo por MIDI OUT (cargador o power bank). Si está conectado a la computadora, revisa el cable: puede ser de solo carga.</td></tr>
                <tr><th>Parpadeo rápido</th><td>Recibiendo una configuración.</td></tr>
                <tr><th>Ráfaga corta</th><td>La configuración enviada tenía errores (no se cambió nada), o al encender se cargó la configuración de fábrica.</td></tr>
            </table>
        </div>`,

        `<div class='plugin-manual' id='estrato-config'>
            <h3>Configurar ESTRATO</h3>
            <p>La forma más simple es el <a href='estrato-config.html'><strong>configurador web</strong></a>:</p>
            <ol>
                <li>Abre el configurador en <strong>Chrome</strong> o <strong>Edge</strong> en una computadora (Safari, Firefox y el iPad todavía no permiten la conexión por USB desde una página).</li>
                <li>Conecta ESTRATO por USB y toca <strong>Conectar ESTRATO</strong>. Elige el puerto (suele llamarse «ESTRATO01», «Arduino» o «usbmodem»). Se carga la configuración que tiene el controlador.</li>
                <li>Toca un footswitch o un pedal (EXP1 y EXP2, arriba del dibujo) y elige qué hace. Cada footswitch muestra en palabras lo que hace («Efecto on/off», «Preset 3») y abajo el mensaje MIDI («CC 80», «PC 3»); el panel termina con un <strong>resumen</strong> de lo que pasa al pisarlo y al mantenerlo. Si dos switches usan el mismo CC, te avisa y te ofrece uno libre. En los pedales, un gráfico muestra qué valor envía en cada posición según la respuesta, el rango y si está invertido. Con <strong>+ Banco</strong> agregas bancos. En el celular, la fila <strong>FS 1–6 · EXP 1 2 · ⚙</strong> arriba del panel pasa de uno a otro sin volver a subir. Mientras editas, los LEDs del dibujo quedan apagados: el estado de los efectos se ve en <strong>Probar</strong>.</li>
                <li>Toca <strong>Guardar en ESTRATO</strong> (mientras haya cambios sin guardar, también aparece abajo en la pantalla). ESTRATO primero revisa la configuración (si algo está mal no cambia nada y te dice qué) y después la guarda. Listo: ya puedes desconectarlo.</li>
            </ol>
            <h4>Probar ESTRATO</h4>
            <p>En la pestaña <strong>Probar</strong> del configurador ves en vivo lo que envía ESTRATO: al pisar un footswitch se enciende en pantalla, con el mensaje MIDI que envió, y los pedales muestran una barra de 0 a 127. Una lista marca qué switches respondieron y si cada pedal llegó a su mínimo y su máximo. Sirve para comprobar que todo funciona sin abrir el DAW. En <strong>Enviar a ESTRATO</strong> puedes mandarle un CC o un Program Change, como lo haría tu software, para ver que los LEDs lo siguen. No necesita conectar el puerto de configuración: escucha el MIDI, como cualquier programa (si en Windows tu DAW tiene tomado ESTRATO01, ciérralo mientras pruebas).</p>

            <h4>Compatibilidad del configurador</h4>
            <table class='estrato-doc-table'>
                <tr><th></th><th>Armar y descargar</th><th>Guardar en ESTRATO</th><th>Probar</th></tr>
                <tr><td><strong>Chrome, Edge u Opera</strong> en Windows 10/11, macOS, Linux o ChromeOS</td><td>Sí</td><td>Sí</td><td>Sí</td></tr>
                <tr><td><strong>Firefox</strong> en computadora</td><td>Sí</td><td>No</td><td>Sí</td></tr>
                <tr><td><strong>Safari</strong> (Mac)</td><td>Sí</td><td>No</td><td>No</td></tr>
                <tr><td><strong>Chrome en Android</strong> (adaptador USB OTG)</td><td>Sí</td><td>No</td><td>Sí</td></tr>
                <tr><td><strong>iPhone y iPad</strong></td><td>Sí</td><td>No</td><td>No</td></tr>
            </table>
            <p>Guardar usa <em>Web Serial</em>, que por ahora solo tienen Chrome, Edge y Opera de computadora (versión 89 o posterior); probar usa <em>Web MIDI</em>. No hace falta instalar drivers. En Linux, si el puerto no aparece o da error de permisos, agrega tu usuario al grupo <code>dialout</code> (o <code>uucp</code>) y vuelve a iniciar sesión. Esto vale solo para el configurador: para tocar, ESTRATO funciona sin drivers en Windows, macOS, Linux e iPad, con cualquier programa.</p>
            <p>Con <strong>Descargar config.txt</strong> guardas una copia en tu computadora, y con <strong>Abrir archivo</strong> la vuelves a cargar. En el navegador que no permite la conexión puedes igual armar la configuración y descargarla para enviarla después desde otra computadora.</p>
            <p>Si el configurador no encuentra el puerto, cierra cualquier otro programa que lo esté usando (por ejemplo el monitor serie del IDE de Arduino) y prueba con <em>«Mostrar todos los puertos»</em>. Los programas de música (Ableton, Logic, etc.) pueden seguir abiertos: usan el MIDI, no el puerto de configuración.</p>

            <h4>El archivo config.txt</h4>
            <p>La configuración es un archivo de texto que también se puede escribir a mano: una línea por control. Lo que va después de <code>#</code> es un comentario.</p>
            <pre><code>CHANNEL = 1              # canal MIDI general
LONGTIME = 600           # ms de la pisada larga

FS6 = BANK +1            # antes del primer BANK: igual en todos los bancos
FS6 LONG = BANK 1

BANK 1
FS1 = CC 80              # Drive (alterna)
FS2 = CC 64 MOMENTARY    # mientras lo pisas
FS5 = PC -1 MAX 7        # preset anterior (0 a 7)

BANK 2
FS1 = PC 5 CH 2 + CC 80  # preset 5 del ampli y Drive
EXP1 = CC 11 CURVE SOFT</code></pre>
            <p>El configurador muestra el texto de lo que armaste en <em>«Ver la configuración como texto»</em>.</p>

            <h4>Configuración de fábrica</h4>
            <table class='estrato-doc-table'>
                <tr><th>FS1 · FS2</th><td>CC 80 · CC 81, alterna</td></tr>
                <tr><th>FS3 · FS4</th><td>CC 82 · CC 83, mientras lo pisas</td></tr>
                <tr><th>FS5 · FS6</th><td>Preset 0 · preset 1</td></tr>
                <tr><th>EXP1 · EXP2</th><td>CC 11 · CC 7</td></tr>
                <tr><th>General</th><td>Canal 1, un banco, pisada larga de 500 ms (sin funciones largas)</td></tr>
            </table>
            <p>Para volver a fábrica: en el configurador, <strong>Volver a fábrica</strong> y luego <strong>Guardar en ESTRATO</strong>.</p>
        </div>`,

        `<div class='plugin-manual' id='estrato-specs'>
            <h3>Especificaciones</h3>
            <table class='estrato-doc-table'>
                <tr><th>Footswitches</th><td>6, en dos filas de tres, con un LED cada uno</td></tr>
                <tr><th>Bancos</th><td>Hasta 4, de 6 footswitches cada uno</td></tr>
                <tr><th>Por pisada</th><td>Hasta 4 mensajes MIDI, más una función de pisada larga</td></tr>
                <tr><th>Mensajes</th><td>Control Change, Program Change (fijo o ±1), notas; canal MIDI 1–16 por mensaje</td></tr>
                <tr><th>Expresión</th><td>2 entradas TRS para pedales de expresión (10 kΩ recomendado)</td></tr>
                <tr><th>Conexión</th><td>USB-MIDI class compliant (nombre «ESTRATO01») y MIDI OUT</td></tr>
                <tr><th>Compatibilidad</th><td>Windows, macOS, Linux, iPadOS; cualquier DAW, plugin o equipo con MIDI</td></tr>
                <tr><th>Alimentación</th><td>5 V por USB (computadora, cargador o power bank)</td></tr>
                <tr><th>Configuración</th><td>Configurador web (Chrome / Edge) o archivo config.txt; queda guardada en el controlador</td></tr>
                <tr><th>Carcasa</th><td>Madera con vetas de resina epoxi, hecha a mano por Vórtice: cada unidad es única</td></tr>
            </table>

            <h3>Solución de problemas</h3>
            <ul>
                <li><strong>No aparece en mi programa:</strong> revisa que el cable USB sea de datos (no solo de carga): el LED de estado debe quedar fijo, sin cortes. En el programa, activa ESTRATO01 como entrada MIDI.</li>
                <li><strong>Un switch no hace nada en mi plugin:</strong> usa el <em>MIDI Learn</em> del plugin y pisa el switch, o revisa en el configurador que el número de CC y el canal coincidan.</li>
                <li><strong>El pedal de expresión no llega al máximo o va al revés:</strong> ajusta el rango o activa «Invertir el sentido» en el configurador. Usa un cable TRS (estéreo).</li>
                <li><strong>Ráfaga del LED de estado al encender:</strong> el controlador cargó la configuración de fábrica (por ejemplo después de una actualización). Vuelve a guardar tu configuración.</li>
            </ul>
        </div>`
    ]
};

window.docsTranslations.en.estrato = {
    "title": "ESTRATO #01 · MIDI Controller",
    "subtitle": "User manual. Six footswitches, two expression pedals and up to four banks, set up from your browser.",
    "ctaText": "<strong>Set up your ESTRATO from the browser.</strong> Choose what each footswitch does and save it over USB, nothing to install (Chrome or Edge on a computer).",
    "ctaBtn": "Open the configurator",
    "sections": [
        `<div class='plugin-manual' id='estrato-general'>
            <h3>What it is</h3>
            <p><strong>ESTRATO #01</strong> is a MIDI foot controller: each footswitch sends MIDI messages to your computer, plugin, amp or multi-effect. Use it to turn effects on and off, change presets, play notes or samples and move parameters with expression pedals.</p>
            <ul>
                <li><strong>No drivers:</strong> it is <em>class compliant</em>. Plug it in over USB and it shows up as <strong>ESTRATO01</strong> on Windows, macOS, Linux and iPad.</li>
                <li><strong>Remembers its setup:</strong> whatever you save stays in the controller even when unplugged.</li>
                <li><strong>No computer needed:</strong> everything sent over USB also goes out of the <strong>MIDI OUT</strong>. Powered by a USB charger, it controls an amp or a multi-effect directly.</li>
            </ul>

            <h4>Connections</h4>
            <table class='estrato-doc-table'>
                <tr><th>USB</th><td>Power and MIDI with the computer (or iPad, with an adapter).</td></tr>
                <tr><th>MIDI OUT</th><td>MIDI output for external gear. Sends the same as USB.</td></tr>
                <tr><th>EXP1 · EXP2</th><td>Two inputs for expression pedals with a <strong>TRS</strong> (stereo) cable. They can be plugged and unplugged at any time.</td></tr>
            </table>
        </div>`,

        `<div class='plugin-manual' id='estrato-uso'>
            <h3>Footswitches and LEDs</h3>
            <p>The six footswitches sit in two rows: <strong>FS1, FS2 and FS3</strong> on top and <strong>FS4, FS5 and FS6</strong> below. Each one has its LED. Factory settings: FS1 and FS2 turn an effect on and off, FS3 and FS4 act while pressed, and FS5 and FS6 pick presets 0 and 1.</p>
            <p>Each footswitch can do one of these (or several at once, up to four messages per press):</p>
            <table class='estrato-doc-table'>
                <tr><th>Turn an effect on / off</th><td>Sends a <strong>CC</strong> (Control Change). This is what you use with your software's or plugin's <em>MIDI Learn</em>.</td></tr>
                <tr><th>Pick a preset</th><td>Sends a <strong>PC</strong> (Program Change) to a fixed preset number.</td></tr>
                <tr><th>Next / previous preset</th><td>Steps forward or back from the last preset sent, within the range you choose (for example 0 to 7).</td></tr>
                <tr><th>Play a note</th><td>To trigger samples, loops or clips.</td></tr>
                <tr><th>Change bank</th><td>Changes what all six footswitches do (see "Banks"). Sends no MIDI.</td></tr>
            </table>
            <h4>How it responds (CC and notes)</h4>
            <ul>
                <li><strong>Toggle:</strong> one press turns it on, the next turns it off. The LED stays lit while the effect is on.</li>
                <li><strong>While pressed (momentary):</strong> on when you press, off when you release. The LED is lit while pressed.</li>
                <li><strong>One shot (trigger):</strong> sends the same thing on every press; the LED blinks.</li>
            </ul>
            <p>On preset switches, the LED of the current preset lights up and the other presets on the same channel turn off.</p>
            <p><strong>The LEDs follow your software</strong> (firmware 0.10.0 or later): if the computer sends ESTRATO the same CC or Program Change a footswitch sends, its LED updates even if you made the change with the mouse, and the next press sends the opposite. In Ableton Live, enable <strong>Remote</strong> on the ESTRATO01 output (Preferences → Link, Tempo &amp; MIDI).</p>

            <h4>Hold</h4>
            <p>Each footswitch can have a <strong>second function when held down</strong> (half a second by default; adjustable from 0.2 to 3 seconds). For example: a tap goes to the next preset and holding it goes back to the first. A short LED blink confirms the hold. A switch without a hold function responds instantly.</p>

            <h4>Banks</h4>
            <p>You can have up to <strong>4 banks</strong>, each with its own functions for the six footswitches. With the same six switches you can, for example, run your song effects in bank 1 and your amp presets in bank 2.</p>
            <ul>
                <li>To change banks with your foot, set a footswitch to <strong>"Next bank"</strong>, <strong>"Previous bank"</strong> or <strong>"Go to a bank"</strong>. It is usually left <strong>the same in all banks</strong> (for example FS6 = next bank and, when held, back to bank 1).</li>
                <li>When the bank changes, <strong>the LED of the bank number blinks</strong> for a second (LED 2 = bank 2).</li>
                <li>Each bank <strong>remembers which effects are on</strong>: when you come back, its LEDs are as you left them. Changing banks sends nothing.</li>
                <li>At power-up, ESTRATO starts in bank 1. Expression pedals and general settings are shared by all banks.</li>
            </ul>

            <h4>Expression pedals</h4>
            <p>Each input sends a CC that follows the pedal (factory: <strong>EXP1 = CC 11</strong>, expression/wah; <strong>EXP2 = CC 7</strong>, volume). For each one you can choose the CC number, the range, the response (even, gentle or fast at first), reverse the direction or turn it off. An unplugged pedal sends nothing.</p>

            <h4>Status LED</h4>
            <table class='estrato-doc-table'>
                <tr><th>Steady</th><td>Working and recognized by the computer.</td></tr>
                <tr><th>Steady with a gap every 2 s</th><td>Working without USB data: MIDI goes out of MIDI OUT only (charger or power bank). If it is plugged into a computer, check the cable: it may be charge-only.</td></tr>
                <tr><th>Fast blinking</th><td>Receiving a configuration.</td></tr>
                <tr><th>Short burst</th><td>The configuration sent had errors (nothing changed), or the factory settings were loaded at power-up.</td></tr>
            </table>
        </div>`,

        `<div class='plugin-manual' id='estrato-config'>
            <h3>Setting up ESTRATO</h3>
            <p>The easiest way is the <a href='estrato-config.html'><strong>web configurator</strong></a>:</p>
            <ol>
                <li>Open the configurator in <strong>Chrome</strong> or <strong>Edge</strong> on a computer (Safari, Firefox and iPad do not allow USB connections from a web page yet).</li>
                <li>Plug ESTRATO in over USB and press <strong>Connect ESTRATO</strong>. Choose the port (usually called "ESTRATO01", "Arduino" or "usbmodem"). The controller's current configuration is loaded.</li>
                <li>Tap a footswitch or a pedal (EXP1 and EXP2, above the drawing) and choose what it does. Each footswitch shows what it does in words («Effect on/off», «Preset 3») with the MIDI message below («CC 80», «PC 3»); the panel ends with a <strong>summary</strong> of what happens when you press it and when you hold it. If two switches use the same CC, it warns you and offers a free one. For the pedals, a graph shows which value is sent at each position, given the response, the range and whether it is reversed. Add banks with <strong>+ Bank</strong>. On a phone, the <strong>FS 1–6 · EXP 1 2 · ⚙</strong> row above the panel moves between them without scrolling back up. While editing, the LEDs in the drawing stay off: the effects' state is shown in <strong>Test</strong>.</li>
                <li>Press <strong>Save to ESTRATO</strong> (while there are unsaved changes, it also shows at the bottom of the screen). ESTRATO first checks the configuration (if something is wrong it changes nothing and tells you what) and then saves it. Done: you can unplug it.</li>
            </ol>
            <h4>Testing ESTRATO</h4>
            <p>The configurator's <strong>Test</strong> tab shows live what ESTRATO sends: when you press a footswitch it lights up on screen with the MIDI message it sent, and the pedals show a bar from 0 to 127. A list marks which switches responded and whether each pedal reached its minimum and maximum. Use it to check that everything works without opening your DAW. In <strong>Send to ESTRATO</strong> you can send it a CC or a Program Change, as your software would, to check that the LEDs follow it. It does not need the configuration port: it listens to MIDI like any software (on Windows, if your DAW has ESTRATO01 open, close it while testing).</p>

            <h4>Configurator compatibility</h4>
            <table class='estrato-doc-table'>
                <tr><th></th><th>Build and download</th><th>Save to ESTRATO</th><th>Test</th></tr>
                <tr><td><strong>Chrome, Edge or Opera</strong> on Windows 10/11, macOS, Linux or ChromeOS</td><td>Yes</td><td>Yes</td><td>Yes</td></tr>
                <tr><td><strong>Firefox</strong> on a computer</td><td>Yes</td><td>No</td><td>Yes</td></tr>
                <tr><td><strong>Safari</strong> (Mac)</td><td>Yes</td><td>No</td><td>No</td></tr>
                <tr><td><strong>Chrome on Android</strong> (USB OTG adapter)</td><td>Yes</td><td>No</td><td>Yes</td></tr>
                <tr><td><strong>iPhone and iPad</strong></td><td>Yes</td><td>No</td><td>No</td></tr>
            </table>
            <p>Saving uses <em>Web Serial</em>, which for now only desktop Chrome, Edge and Opera have (version 89 or later); testing uses <em>Web MIDI</em>. No drivers needed. On Linux, if the port does not show up or you get a permission error, add your user to the <code>dialout</code> group (or <code>uucp</code>) and log in again. This only applies to the configurator: for playing, ESTRATO works driverless on Windows, macOS, Linux and iPad, with any software.</p>
            <p><strong>Download config.txt</strong> keeps a copy on your computer, and <strong>Open file</strong> loads it again. In a browser that cannot connect, you can still build the configuration and download it to send later from another computer.</p>
            <p>If the configurator cannot find the port, close any other program using it (for example the Arduino IDE serial monitor) and try <em>"Show all ports"</em>. Music software (Ableton, Logic, etc.) can stay open: it uses MIDI, not the configuration port.</p>

            <h4>The config.txt file</h4>
            <p>The configuration is a text file that can also be written by hand: one line per control. Anything after <code>#</code> is a comment.</p>
            <pre><code>CHANNEL = 1              # general MIDI channel
LONGTIME = 600           # hold time in ms

FS6 = BANK +1            # before the first BANK: same in all banks
FS6 LONG = BANK 1

BANK 1
FS1 = CC 80              # Drive (toggle)
FS2 = CC 64 MOMENTARY    # while pressed
FS5 = PC -1 MAX 7        # previous preset (0 to 7)

BANK 2
FS1 = PC 5 CH 2 + CC 80  # amp preset 5 and Drive
EXP1 = CC 11 CURVE SOFT</code></pre>
            <p>The configurator shows the text of what you built under <em>"See the configuration as text"</em>.</p>

            <h4>Factory settings</h4>
            <table class='estrato-doc-table'>
                <tr><th>FS1 · FS2</th><td>CC 80 · CC 81, toggle</td></tr>
                <tr><th>FS3 · FS4</th><td>CC 82 · CC 83, while pressed</td></tr>
                <tr><th>FS5 · FS6</th><td>Preset 0 · preset 1</td></tr>
                <tr><th>EXP1 · EXP2</th><td>CC 11 · CC 7</td></tr>
                <tr><th>General</th><td>Channel 1, one bank, 500 ms hold (no hold functions)</td></tr>
            </table>
            <p>To go back to factory settings: in the configurator, <strong>Factory settings</strong> and then <strong>Save to ESTRATO</strong>.</p>
        </div>`,

        `<div class='plugin-manual' id='estrato-specs'>
            <h3>Specifications</h3>
            <table class='estrato-doc-table'>
                <tr><th>Footswitches</th><td>6, in two rows of three, with one LED each</td></tr>
                <tr><th>Banks</th><td>Up to 4, of 6 footswitches each</td></tr>
                <tr><th>Per press</th><td>Up to 4 MIDI messages, plus a hold function</td></tr>
                <tr><th>Messages</th><td>Control Change, Program Change (fixed or ±1), notes; MIDI channel 1–16 per message</td></tr>
                <tr><th>Expression</th><td>2 TRS inputs for expression pedals (10 kΩ recommended)</td></tr>
                <tr><th>Connection</th><td>Class-compliant USB-MIDI (named "ESTRATO01") and MIDI OUT</td></tr>
                <tr><th>Compatibility</th><td>Windows, macOS, Linux, iPadOS; any DAW, plugin or MIDI device</td></tr>
                <tr><th>Power</th><td>5 V over USB (computer, charger or power bank)</td></tr>
                <tr><th>Setup</th><td>Web configurator (Chrome / Edge) or config.txt file; stored in the controller</td></tr>
                <tr><th>Enclosure</th><td>Wood with epoxy resin veins, handmade by Vórtice: every unit is unique</td></tr>
            </table>

            <h3>Troubleshooting</h3>
            <ul>
                <li><strong>It does not show up in my software:</strong> check that the USB cable carries data (not charge-only): the status LED must stay steady, with no gaps. In your software, enable ESTRATO01 as a MIDI input.</li>
                <li><strong>A switch does nothing in my plugin:</strong> use the plugin's <em>MIDI Learn</em> and press the switch, or check in the configurator that the CC number and channel match.</li>
                <li><strong>The expression pedal does not reach the maximum or works backwards:</strong> adjust the range or enable "Reverse the direction" in the configurator. Use a TRS (stereo) cable.</li>
                <li><strong>Status LED burst at power-up:</strong> the controller loaded the factory settings (for example after an update). Save your configuration again.</li>
            </ul>
        </div>`
    ]
};
