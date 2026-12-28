// Archivo para la sección: GRAV dumb&bass (oculta en producción: site-flags.js, FEATURES.grav)
// Guía corta en la web; el manual completo es el PDF de assets/grav/.
window.docsTranslations = window.docsTranslations || { es: {}, en: {} };

window.docsTranslations.es.grav = {
    "title": "GRAV dumb&amp;bass",
    "subtitle": "Procesador de bajo para metal moderno, creado junto a G F Fiebelkorn. Gratis. Esta es la guía rápida; el manual completo está en PDF.",
    "pdfTitle": "Manual completo (PDF, 47 páginas)",
    "pdfBody": "Cada pedal, amp y perilla explicados, con capturas, presets de fábrica, consejos de tono y solución de problemas.",
    "pdfEs": "Descargar en español",
    "pdfEn": "Download in English",
    "sections": [
        `<div class='plugin-manual'>
            <h3>Qué es</h3>
            <p>GRAV reúne lo que suele necesitar un tono de bajo: gate, compresor, octava, boost, chorus, auto wah, saturador, filtro de envolvente, pitch shifter polifónico, un drive multibanda de cuatro modelos, tres amplificadores, un cargador de IR y un EQ maestro.</p>
            <p>Su idea es simple: <strong>tú tocas y el plugin se adapta.</strong> La primera vez escucha tu bajo, aprende sus cuerdas, su salida, su tono y cómo tocas; después te pregunta qué música tocas y arma cuatro sonidos para tu bajo: <strong>CLEAN</strong>, <strong>GRIT</strong>, <strong>HEAVY</strong> y <strong>STACK</strong>.</p>
            <p><strong>Formatos:</strong> VST3, AU (macOS) y Standalone, en macOS y Windows.</p>
        </div>`,
        `<div class='plugin-manual'>
            <h3>Primeros pasos</h3>
            <ol>
                <li>Inserta GRAV en una pista de bajo <strong>mono o estéreo</strong>, con el bajo limpio (DI), sin simulación de amplificador antes. En la app Standalone, elige tu interfaz en los ajustes de audio.</li>
                <li>La primera vez aparece <strong>Conecta tu bajo</strong>. Presiona <strong>EMPEZAR</strong> y toca tus riffs de siempre, suave y fuerte, incluida tu cuerda más grave. Después apaga las cuerdas con la mano un momento.</li>
                <li>Revisa la ficha <strong>TU BAJO</strong>, ponle un nombre y presiona <strong>SIGUIENTE</strong>.</li>
                <li>En <strong>¿QUÉ TOCAS?</strong>, arrastra tus estilos hacia <strong>TU TONO</strong> y presiona <strong>BUILD MY SOUND</strong>.</li>
                <li>Listo: tienes CLEAN, GRIT, HEAVY y STACK hechos para tu bajo.</li>
            </ol>
            <p class='muted'>Nada cambia tu sonido hasta que presionas BUILD MY SOUND. También puedes saltar el recorrido e ir directo a los presets.</p>
        </div>`,
        `<div class='plugin-manual'>
            <h3>Las vistas</h3>
            <ul>
                <li><strong>YOUR SOUND:</strong> tu bajo, tus cuatro sonidos, <strong>SHAPE IT</strong> (más graves, más gruñido, más clank… en palabras), tu gusto y sugerencias.</li>
                <li><strong>FX:</strong> la pedalera; cada pedal puede ir antes del amp o en el FX LOOP, en el orden que quieras.</li>
                <li><strong>AMP:</strong> VINTAGE, MODERN o SOLID STATE, la caja (IR) con mezcla y filtros, y la toma directa. Incluye la búsqueda de IRs de TONE3000.</li>
                <li><strong>EXPERT:</strong> tres canales en paralelo (limpio, grit y la cadena completa) con mezclador y crossover. Se muestra con un clic en la cara.</li>
                <li><strong>EQ:</strong> EQ maestro, limitador de salida y DRIVE EQ.</li>
                <li><strong>LIVE:</strong> seis footswitches con bancos y MIDI learn, para tocar en vivo.</li>
            </ul>
        </div>`,
        `<div class='plugin-manual'>
            <h3>Instalación</h3>
            <ul>
                <li><strong>macOS:</strong> instalador <code>.pkg</code> con la app Standalone, VST3 y Audio Unit.</li>
                <li><strong>Windows:</strong> instalador <code>.exe</code> con la app Standalone y VST3 (puedes elegir cuáles).</li>
                <li>Si el sistema avisa que el instalador no está firmado: en macOS, clic derecho › <strong>Abrir</strong>; en Windows, <strong>Más información › Ejecutar de todas formas</strong>.</li>
                <li>Después, abre tu DAW y vuelve a escanear los plugins.</li>
            </ul>
            <p><strong>Tus archivos:</strong> presets, perfiles de bajo e IRs viven en <code>Documentos/GRAV</code> y se conservan al actualizar o desinstalar. <strong>Privacidad:</strong> tus perfiles, escaneos y gusto quedan en tu computadora; no se envía nada.</p>
        </div>`
    ]
};

window.docsTranslations.en.grav = {
    "title": "GRAV dumb&amp;bass",
    "subtitle": "A bass processor for modern metal, made together with G F Fiebelkorn. Free. This is the quick guide; the full manual is a PDF.",
    "pdfTitle": "Full manual (PDF, 45 pages)",
    "pdfBody": "Every pedal, amp and knob explained, with screenshots, factory presets, tone tips and troubleshooting.",
    "pdfEs": "Descargar en español",
    "pdfEn": "Download in English",
    "sections": [
        `<div class='plugin-manual'>
            <h3>What it is</h3>
            <p>GRAV brings together what a bass tone usually needs: a noise gate, a compressor, an octave, a clean boost, a chorus, an auto wah, a saturator, an envelope filter, a polyphonic pitch shifter, a four-model multiband drive, three amplifiers, an IR loader and a master EQ.</p>
            <p>Its main idea is simple: <strong>you play and the plugin adapts.</strong> The first time, it listens to your bass and learns its strings, output, tone and how you play; then it asks what music you play and builds four sounds for your bass: <strong>CLEAN</strong>, <strong>GRIT</strong>, <strong>HEAVY</strong> and <strong>STACK</strong>.</p>
            <p><strong>Formats:</strong> VST3, AU (macOS) and Standalone, on macOS and Windows.</p>
        </div>`,
        `<div class='plugin-manual'>
            <h3>Quick start</h3>
            <ol>
                <li>Insert GRAV on a <strong>mono or stereo</strong> bass track, with your bass clean (DI), with no amp simulation before it. In the Standalone app, choose your audio interface in the audio settings.</li>
                <li>The first time, <strong>Plug in your bass</strong> appears. Press <strong>START SCAN</strong> and play your usual riffs, soft and hard, including your lowest string. Then mute the strings with your hand for a moment.</li>
                <li>Check the <strong>YOUR BASS</strong> card, give your bass a name and press <strong>NEXT</strong>.</li>
                <li>In <strong>WHAT DO YOU PLAY?</strong>, drag your styles towards <strong>YOUR TONE</strong> and press <strong>BUILD MY SOUND</strong>.</li>
                <li>Done: you get CLEAN, GRIT, HEAVY and STACK, made for your bass.</li>
            </ol>
            <p class='muted'>Nothing changes your sound until you press BUILD MY SOUND. You can also skip the tour and go straight to the presets.</p>
        </div>`,
        `<div class='plugin-manual'>
            <h3>The views</h3>
            <ul>
                <li><strong>YOUR SOUND:</strong> your bass, your four sounds, <strong>SHAPE IT</strong> (more low end, more growl, more clank… in words), your taste and suggestions.</li>
                <li><strong>FX:</strong> the pedalboard; each pedal can go before the amp or in the FX LOOP, in any order.</li>
                <li><strong>AMP:</strong> VINTAGE, MODERN or SOLID STATE, the cab (IR) with mix and filters, and the direct signal. Includes TONE3000 IR browsing.</li>
                <li><strong>EXPERT:</strong> three parallel channels (clean, grit and the full chain) with a mixer and a crossover. Shown with a click on the face.</li>
                <li><strong>EQ:</strong> master EQ, output limiter and DRIVE EQ.</li>
                <li><strong>LIVE:</strong> six footswitches with banks and MIDI learn, for playing live.</li>
            </ul>
        </div>`,
        `<div class='plugin-manual'>
            <h3>Installation</h3>
            <ul>
                <li><strong>macOS:</strong> <code>.pkg</code> installer with the Standalone app, VST3 and Audio Unit.</li>
                <li><strong>Windows:</strong> <code>.exe</code> installer with the Standalone app and VST3 (you choose which).</li>
                <li>If the system warns that the installer is unsigned: on macOS, right-click › <strong>Open</strong>; on Windows, <strong>More info › Run anyway</strong>.</li>
                <li>Then open your DAW and rescan plugins.</li>
            </ul>
            <p><strong>Your files:</strong> presets, bass profiles and IRs live in <code>Documents/GRAV</code> and are kept when you update or uninstall. <strong>Privacy:</strong> your profiles, scans and taste stay on your computer; nothing is sent.</p>
        </div>`
    ]
};
