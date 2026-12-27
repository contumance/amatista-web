/* =========================================
   ESTRATO · Configurador
   Edita la configuración del controlador (footswitches, bancos, pedales de
   expresión) y la guarda por USB con Web Serial (Chrome / Edge), con el
   mismo protocolo que tools/amatista_config.py del firmware:
     CHECK + líneas + END  -> el controlador valida sin cambiar nada
     BEGIN + líneas + END  -> las guarda (tienen que ser las mismas)
     SHOW                  -> configuración actual
   El formato del archivo está en estrato-config-format.js.
   ========================================= */
(function () {
    'use strict';

    const F = window.EstratoFormat;
    const { CC, NOTE, PC, PC_UP, PC_DOWN, BANK, BANK_STEP } = F.TYPES;
    const NUM_SW = F.NUM_SW;
    const STORE_KEY = 'estrato_config_draft_v1';
    const REPLY_TIMEOUT = 5000;
    const SAVE_TIMEOUT = 40000;   // al guardar, la EEPROM tarda (~3 ms por byte que cambia)
    const MIN_FW = [0, 9, 0];
    const KNOWN_VIDS = [0x2341, 0x2A03, 0x1B4F];   // Arduino y SparkFun (Pro Micro)

    // ---------------------------------------------------------------
    // Textos (ES / EN)
    // ---------------------------------------------------------------
    const T = {
        es: {
            'eyebrow': 'ESTRATO #01 · Configurador',
            'title': 'Configura tu ESTRATO',
            'lead': 'Elige qué hace cada footswitch y cada pedal, y guárdalo en tu ESTRATO por USB. No hace falta instalar nada: funciona en <strong>Chrome</strong> o <strong>Edge</strong> en una computadora. Si tienes dudas, el <a href="docs.html#estrato">manual de usuario</a> explica cada opción.',
            'unsupported-title': 'Este navegador no puede conectarse a ESTRATO.',
            'unsupported-body': ' Para guardar la configuración en el controlador abre esta página en <strong>Chrome</strong> o <strong>Edge</strong> en una computadora (Windows, Mac o Linux). Aquí igual puedes armarla y descargar el archivo <code>config.txt</code> para enviarlo después.',
            'connect': 'Conectar ESTRATO',
            'read': 'Leer de ESTRATO',
            'save': 'Guardar en ESTRATO',
            'disconnect': 'Desconectar',
            'all-ports': '¿No aparece en la lista? Mostrar todos los puertos',
            'compat-title': 'Compatibilidad: navegadores y sistemas',
            'compat-col-where': 'Dónde',
            'compat-col-build': 'Armar y descargar',
            'compat-col-usb': 'Guardar en ESTRATO',
            'compat-row-chrome': '<strong>Chrome, Edge u Opera</strong> en una computadora: Windows 10/11, macOS, Linux o ChromeOS',
            'compat-row-firefox': '<strong>Firefox</strong> en una computadora',
            'compat-row-safari': '<strong>Safari</strong> (Mac)',
            'compat-row-android': '<strong>Chrome en Android</strong> (con adaptador USB OTG)',
            'compat-row-ios': '<strong>iPhone y iPad</strong> (cualquier navegador)',
            'compat-col-test': 'Probar (MIDI)',
            'compat-note-test': 'La pestaña <strong>Probar</strong> usa <em>Web MIDI</em>, que también tienen Firefox de computadora (pide un permiso) y Chrome en Android. Safari, iPhone e iPad no lo tienen.',
            'board-help-test': 'Pisa los footswitches de ESTRATO: aquí se encienden los LEDs como en el equipo y cada switch que responde queda marcado con ✓.',
            't-role-pc': 'elige el preset',
            'compat-no': 'No',
            'compat-note-why': 'Para hablar con ESTRATO por USB, la página usa <em>Web Serial</em>, que por ahora solo tienen Chrome, Edge y Opera de computadora (versión 89 o posterior; conviene tenerlos actualizados). No hace falta instalar drivers ni programas.',
            'compat-note-file': 'Desde un navegador sin conexión puedes armar la configuración, descargar el <code>config.txt</code> y luego abrirlo en Chrome o Edge en una computadora para guardarlo.',
            'compat-note-midi': 'Esto es solo para <em>configurar</em>. Para <em>tocar</em>, ESTRATO funciona como controlador MIDI USB sin drivers en Windows, macOS, Linux e iPad, con cualquier programa o navegador.',
            'compat-note-linux': 'En Linux, si no aparece el puerto o da error de permisos, agrega tu usuario al grupo <code>dialout</code> (o <code>uucp</code>, según la distribución) y vuelve a iniciar sesión.',
            'compat-you-ok': 'Tu navegador: puede conectarse ✓',
            'compat-you-no': 'Tu navegador: solo armar y descargar',
            'mode-edit': 'Editar',
            'mode-test': 'Probar',
            't-title': 'Probar ESTRATO',
            't-help': 'Pisa los footswitches y mueve los pedales: aquí ves en vivo lo que envía ESTRATO por MIDI, igual que lo recibe tu programa. Para saber qué switch fue, se usa la configuración en pantalla.',
            't-help-noserial': 'Consejo: conecta ESTRATO arriba (o lee su configuración) para que la prueba use la configuración real de la placa.',
            't-device': 'Entrada MIDI',
            't-start': 'Empezar a escuchar',
            't-asking': 'Pidiendo permiso para usar MIDI…',
            't-listening': 'Escuchando {0}',
            't-no-input': 'No se encuentra ESTRATO como entrada MIDI. ¿Está enchufado por USB?',
            't-choose': 'Elige la entrada de ESTRATO (suele llamarse «ESTRATO01»).',
            't-denied': 'El navegador no dio permiso para usar MIDI. Haz clic en el ícono del candado junto a la dirección, permite «Dispositivos MIDI» y vuelve a intentar.',
            't-busy': 'No se pudo abrir {0}: otro programa lo está usando. En Windows solo un programa a la vez puede usar una entrada MIDI: cierra tu DAW o desactiva ESTRATO01 en sus preferencias y vuelve a intentar.',
            't-unsupported': 'Este navegador no tiene Web MIDI. Para probar usa Chrome, Edge u Opera (computadora o Android) o Firefox de computadora.',
            't-reset': 'Reiniciar la prueba',
            't-switches': 'Footswitches que respondieron',
            't-unassigned': 'Sin función en ningún banco (no envían MIDI, no se pueden probar aquí): {0}.',
            't-pedals': 'Pedales de expresión',
            't-exp-off': 'apagado en la configuración',
            't-exp-wait': 'mueve el pedal de punta a punta',
            't-min': 'mínimo',
            't-max': 'máximo',
            't-log': 'Mensajes recibidos',
            't-log-empty': 'Todavía no llegó nada. Pisa un footswitch.',
            't-total': '{0} mensajes',
            't-role-on': 'prende',
            't-role-off': 'apaga',
            't-role-step': 'cambia de preset',
            't-role-note-on': 'toca',
            't-role-note-off': 'suelta',
            't-long': '(larga)',
            't-or': ' o ',
            't-nomatch': 'no coincide con la configuración en pantalla',
            't-bank-guess': '→ banco {0}',
            't-note': 'Nota {0}',
            't-note-off': 'Nota {0} off',
            't-vel': 'vel {0}',
            't-ch': 'canal {0}',
            't-sent': '→ enviado a ESTRATO',
            't-sent-none': 'ningún switch lo sigue',
            's-title': 'Enviar a ESTRATO',
            's-help': 'Haz de cuenta que eres tu software: envía un CC o un Program Change al controlador. Con firmware 0.10.0 o posterior, los LEDs de ESTRATO lo siguen (los toggles que envían ese CC y el switch con ese PC), y aquí se ve lo mismo.',
            's-type': 'Mensaje',
            's-channel': 'Canal',
            's-number-cc': 'Número de CC',
            's-number-pc': 'Programa',
            's-value': 'Valor',
            's-from': 'Copiar de un footswitch',
            's-send': 'Enviar',
            's-output': 'Salida MIDI',
            's-no-output': 'No se encuentra la salida MIDI de ESTRATO (suele llamarse «ESTRATO01»).',
            's-error': 'No se pudo enviar por {0}: {1}',
            'st-off': 'Sin conectar',
            'st-off-sub': 'Puedes armar la configuración y descargarla. Conecta ESTRATO por USB para leer y guardar.',
            'st-nosupport-sub': 'Arma la configuración y descárgala; para enviarla usa Chrome o Edge.',
            'st-connecting': 'Conectando…',
            'st-on': 'ESTRATO conectado',
            'st-on-sub': 'Firmware {0}. Lo que ves es la configuración del controlador.',
            'st-on-sub-edit': 'Firmware {0}.',
            'dirty': 'Tienes cambios que todavía no están en ESTRATO. Toca <strong>Guardar en ESTRATO</strong> para enviarlos.',
            'global-btn': 'Ajustes generales',
            'board-help': 'Toca un footswitch o un pedal para elegir qué hace. Los switches están como en el equipo: FS1–FS3 arriba, FS4–FS6 abajo.',
            'bank': 'Banco {0}',
            'add-bank': '+ Banco',
            'remove-bank': 'Quitar el banco {0}',
            'confirm-remove-bank': '¿Quitar el banco {0}? Se pierde lo que tiene configurado.',
            'bank-hint-noswitch': 'Para cambiar de banco con el pie, elige en algún footswitch «Banco siguiente» o «Ir a un banco», y marca «Igual en todos los bancos» para tenerlo en todos.',
            'bank-hint': 'Cada banco tiene sus propios 6 footswitches. Los pedales de expresión y los ajustes generales son los mismos para todos.',
            'fs': 'FS{0}',
            'long-badge': '+ larga',
            'nothing': 'Sin función',
            'tap-to-set': '+ Asignar',
            'f-cc-toggle': 'Efecto on/off',
            'f-cc-momentary': 'Efecto momentáneo',
            'f-cc-trigger': 'Disparo',
            'f-note': 'Nota {0}',
            'f-pc': 'Preset {0}',
            'f-pcup': 'Preset siguiente',
            'f-pcdown': 'Preset anterior',
            'f-bank': 'Ir al banco {0}',
            'f-bankup': 'Banco siguiente',
            'f-bankdown': 'Banco anterior',
            'cc-name-1': 'Modulación',
            'cc-name-7': 'Volumen',
            'cc-name-11': 'Expresión',
            'jump-label': 'Editar otro',
            'savebar': 'Tienes cambios sin guardar.',
            'cc-free': 'Usar un CC libre ({0})',
            'cc-shared': 'Ojo: {0} también usa el CC {1} en este banco; se prenden y apagan juntos.',
            'sum-long-none': 'Al mantenerlo pisado no hace nada (responde al instante).',
            'seconds': '{0} s',
            'exp-graph': 'Qué envía según la posición del pedal',
            'exp-graph-x0': 'talón',
            'exp-graph-x1': 'punta',
            'exp': 'EXP{0}',
            'exp-off': 'apagado',
            // Panel de switch
            'name': 'Nombre (opcional)',
            'name-ph': 'p. ej. Drive, Delay',
            'tab-short': 'Al pisar',
            'tab-long': 'Al mantener pisado',
            'long-help': 'Una segunda función al mantener el switch pisado {0} (se cambia en Ajustes generales). Si no la usas, el switch responde al instante.',
            'same-all': 'Igual en todos los bancos',
            'same-all-help': 'Lo que elijas aquí vale para los {0} bancos.',
            'what': '¿Qué hace?',
            'type-none': 'Nada (sin función)',
            'type-cc': 'Prender / apagar un efecto (CC)',
            'type-pc': 'Elegir un preset (PC)',
            'type-pcup': 'Preset siguiente (PC +1)',
            'type-pcdown': 'Preset anterior (PC −1)',
            'type-note': 'Tocar una nota',
            'type-bank': 'Ir a un banco de ESTRATO',
            'type-bankup': 'Banco siguiente de ESTRATO',
            'type-bankdown': 'Banco anterior de ESTRATO',
            'msg-n': 'Mensaje {0}',
            'add-msg': '+ Enviar también otro mensaje',
            'add-msg-help': 'Una pisada puede enviar hasta 4 mensajes, en orden (p. ej. un preset del ampli y un efecto).',
            'remove': 'Quitar',
            'cc-number': 'Número de CC',
            'cc-help': 'El número que tu programa o equipo asigna a ese efecto (MIDI Learn).',
            'pc-number': 'Número de programa',
            'pc-help': 'De 0 a 127. Muchos equipos cuentan desde 1: su preset 1 es el programa 0.',
            'note-number': 'Nota',
            'velocity': 'Velocidad (fuerza)',
            'value-on': 'Valor al prender',
            'value-off': 'Valor al apagar',
            'channel': 'Canal MIDI',
            'channel-global': 'El general ({0})',
            'advanced': 'Más opciones',
            'range-min': 'Desde el programa',
            'range-max': 'Hasta el programa',
            'wrap': 'Al llegar al final, volver al principio',
            'range-help': 'Avanza o retrocede desde el último preset enviado. El primero que envía es el «desde».',
            'bank-target': 'Banco',
            'bank-missing': 'El banco {0} no existe todavía: este switch no hará nada hasta que lo agregues.',
            'bank-help': 'Cambia los 6 footswitches al otro banco. No envía MIDI.',
            'bankstep-help': 'Pasa al banco siguiente o anterior (del último vuelve al primero). No envía MIDI.',
            'mode': '¿Cómo responde?',
            'mode-toggle': 'Alterna',
            'mode-toggle-d': 'Una pisada prende, la siguiente apaga. El LED muestra si está prendido.',
            'mode-momentary': 'Mientras lo pisas',
            'mode-momentary-d': 'Prende al pisar y apaga al soltar.',
            'mode-trigger': 'Un disparo',
            'mode-trigger-d': 'Envía siempre lo mismo en cada pisada.',
            'summary': 'Resumen',
            'sum-none': 'No hace nada.',
            'sum-cc-toggle': 'prende y apaga el CC {0}',
            'sum-cc-momentary': 'prende el CC {0} mientras lo pisas',
            'sum-cc-trigger': 'envía el CC {0} (valor {1})',
            'sum-note-toggle': 'toca la nota {0} y la suelta en la pisada siguiente',
            'sum-note-momentary': 'toca la nota {0} mientras lo pisas',
            'sum-note-trigger': 'toca la nota {0}',
            'sum-pc': 'elige el preset {0}',
            'sum-pcup': 'pasa al preset siguiente ({0}–{1})',
            'sum-pcdown': 'vuelve al preset anterior ({0}–{1})',
            'sum-bank': 'va al banco {0}',
            'sum-bankup': 'pasa al banco siguiente',
            'sum-bankdown': 'vuelve al banco anterior',
            'sum-ch': ' (canal {0})',
            'sum-short': 'Al pisar, ',
            'sum-long': 'Al mantenerlo pisado, ',
            'and': ' y ',
            // Global
            'global-title': 'Ajustes generales',
            'global-help': 'Valen para todos los bancos.',
            'g-channel': 'Canal MIDI general',
            'g-channel-help': 'El que usan todos los mensajes que no eligen otro canal.',
            'g-longtime': 'Tiempo de la pisada larga',
            'g-longtime-help': 'Cuánto hay que mantener pisado un switch para su segunda función.',
            'g-pcreset': 'Al elegir un preset, apagar los efectos de ese canal',
            'g-pcreset-help': 'Útil si cada preset empieza con los efectos apagados: los LEDs se apagan solos (no envía nada).',
            // EXP
            'exp-title': 'Pedal de expresión {0}',
            'exp-help': 'Un pedal de expresión con cable TRS (estéreo). Envía un CC que sube y baja con el pedal.',
            'exp-enabled': 'Usar esta entrada',
            'exp-cc': 'Número de CC',
            'exp-cc-help': 'Toca uno de los típicos o escribe el número que use tu programa.',
            'exp-min': 'Valor mínimo',
            'exp-max': 'Valor máximo',
            'exp-curve': 'Respuesta',
            'curve-linear': 'Pareja (lineal)',
            'curve-soft': 'Suave al principio',
            'curve-hard': 'Rápida al principio',
            'curve-linear-d': 'Sube igual en todo el recorrido.',
            'curve-soft-d': 'Más control cerca del talón.',
            'curve-hard-d': 'Sube rápido y se afina cerca de la punta.',
            'exp-invert': 'Invertir el sentido (pedal al revés)',
            // Archivo
            'file-title': 'Archivo',
            'file-body': 'Guarda tu configuración en tu computadora para tener una copia o para compartirla. Es un archivo de texto (<code>config.txt</code>) que también se puede editar a mano: el formato está en el manual.',
            'download': 'Descargar config.txt',
            'open': 'Abrir archivo',
            'factory': 'Volver a fábrica',
            'confirm-factory': '¿Volver a la configuración de fábrica? Se reemplaza lo que tienes en pantalla (en ESTRATO no cambia nada hasta que guardes).',
            'see-text': 'Ver la configuración como texto',
            'manual-link': 'Manual de usuario',
            'file-header': 'ESTRATO #01 - configuración creada con amatista-efectos.online/estrato-config.html',
            'file-common': 'Iguales en todos los bancos',
            'open-errors-title': 'El archivo tiene errores',
            'open-errors-body': 'No se cargó. Corrige estas líneas y vuelve a abrirlo:',
            'open-ok': 'Archivo cargado: {0}. Revísalo y toca Guardar en ESTRATO.',
            // Diálogos
            'close': 'Cerrar',
            'ok': 'Listo',
            'retry': 'Reintentar',
            'm-connect-fail': 'No se pudo conectar',
            'm-connect-busy': 'El puerto está ocupado por otro programa (por ejemplo el monitor serie del IDE de Arduino o la herramienta de configuración). Ciérralo y vuelve a intentar.',
            'm-connect-noanswer': 'ESTRATO no respondió. Desconéctalo, vuelve a conectarlo y prueba otra vez.',
            'm-connect-other': 'Detalle: {0}',
            'm-old-fw': 'Firmware antiguo',
            'm-old-fw-body': 'Tu ESTRATO tiene el firmware {0}. Este configurador necesita la versión 0.9.0 o posterior. Puedes armar la configuración y descargarla, pero para guardarla hay que actualizar el firmware (escríbenos y te ayudamos).',
            'm-not-estrato': 'Ese dispositivo no parece ser un ESTRATO',
            'm-not-estrato-body': 'Respondió algo inesperado. Elige el puerto de ESTRATO (suele llamarse «ESTRATO01», «Arduino» o «usbmodem»).',
            'm-reading': 'Leyendo la configuración…',
            'm-checking': 'Revisando la configuración…',
            'm-checking-body': 'ESTRATO la revisa antes de guardar. Todavía no cambia nada.',
            'm-saving': 'Guardando en ESTRATO…',
            'm-saving-body': 'No lo desconectes. Puede tardar unos segundos.',
            'm-saved': '¡Guardado!',
            'm-saved-body': 'ESTRATO ya está usando la nueva configuración y la recuerda aunque lo desconectes.',
            'm-saved-warn': 'Avisos de ESTRATO (no impiden usarla):',
            'm-check-errors': 'ESTRATO encontró errores',
            'm-check-errors-body': 'No se cambió nada en el controlador. Revisa:',
            'm-err-line': '{0}: {1}',
            'm-save-fail': 'No se pudo guardar',
            'm-save-partial': 'El envío se cortó a la mitad: ESTRATO quedó con una parte. Vuelve a tocar Guardar en ESTRATO.',
            'm-save-factory': 'ESTRATO recibió algo distinto de lo que había revisado y por seguridad volvió a la configuración de fábrica. Vuelve a tocar Guardar.',
            'm-save-eeprom': 'ESTRATO no pudo escribir su memoria. Vuelve a intentarlo; si se repite, escríbenos.',
            'm-timeout': 'ESTRATO dejó de responder. Revisa el cable y vuelve a conectarlo.',
            'm-lost': 'Se desconectó ESTRATO',
            'm-lost-body': 'Se perdió la conexión USB. Tus cambios siguen en pantalla: vuelve a conectarlo para guardarlos.',
            'm-verify-fail': 'Se guardó, pero al leerla de nuevo no coincide del todo. Toca Leer de ESTRATO para ver lo que quedó.',
            'm-local-errors': 'La configuración tiene un problema',
            'm-read-unsaved': 'Tienes cambios sin guardar en ESTRATO. ¿Reemplazarlos por lo que tiene el controlador?',
            'm-unsaved-leave': 'Tienes cambios sin guardar en ESTRATO.',
            'where-global': 'Ajustes generales',
            'where-sw': 'Banco {0}, FS{1}',
            'where-long': 'Banco {0}, FS{1} (pisada larga)',
            'where-line': 'Línea {0}',
            // Errores del firmware, en palabras simples
            'e-ERR_BAD_RANGE': 'el «desde» es mayor que el «hasta»',
            'e-ERR_UNKNOWN_KEY': 'no se reconoce el control',
            'e-ERR_BAD_TYPE': 'se esperaba CC, PC, NOTE, BANK u OFF',
            'e-ERR_EXP_NOT_CC': 'los pedales de expresión solo envían CC',
            'e-ERR_MISSING_NUMBER': 'falta un número',
            'e-ERR_NOT_A_NUMBER': 'no es un número',
            'e-ERR_OUT_OF_RANGE': 'valor fuera de rango (0–127, canal 1–16, banco 1–4, tiempo 200–3000)',
            'e-ERR_MISSING_VALUE': 'a una opción le falta el valor',
            'e-ERR_UNKNOWN_OPTION': 'opción desconocida',
            'e-ERR_BAD_CURVE': 'la curva tiene que ser LINEAR, SOFT o HARD',
            'e-ERR_BAD_ONOFF': 'se esperaba ON u OFF',
            'e-ERR_TOO_MANY_MSGS': 'como máximo 4 mensajes por pisada',
            'e-ERR_TWO_STEPS': 'solo un «preset siguiente/anterior» por pisada',
            'e-ERR_MODE_CONFLICT': 'una pisada tiene un solo modo',
            'e-ERR_OFF_ALONE': '«sin función» no se combina con otros mensajes',
            'e-ERR_TWO_BANKS': 'solo un cambio de banco por pisada',
            'e-ERR_BANK_SECTION': 'BANK n solo en un archivo',
            'e-ERR_LINE_TOO_LONG': 'línea demasiado larga (máximo 160 caracteres)',
            'e-WARN_MODE_IGNORED': 'el modo (toggle, momentary, trigger) solo afecta a CC y notas',
            'e-WARN_KNOB_OBSOLETE': 'KNOB ya no existe (usa EXP2): se ignora',
            'notes': ['Do', 'Do#', 'Re', 'Re#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si']
        },
        en: {
            'eyebrow': 'ESTRATO #01 · Configurator',
            'title': 'Set up your ESTRATO',
            'lead': 'Choose what each footswitch and pedal does, and save it to your ESTRATO over USB. Nothing to install: it works in <strong>Chrome</strong> or <strong>Edge</strong> on a computer. If in doubt, the <a href="docs.html#estrato">user manual</a> explains every option.',
            'unsupported-title': 'This browser cannot connect to ESTRATO.',
            'unsupported-body': ' To save the configuration to the controller, open this page in <strong>Chrome</strong> or <strong>Edge</strong> on a computer (Windows, Mac or Linux). You can still build it here and download the <code>config.txt</code> file to send later.',
            'connect': 'Connect ESTRATO',
            'read': 'Read from ESTRATO',
            'save': 'Save to ESTRATO',
            'disconnect': 'Disconnect',
            'all-ports': 'Not in the list? Show all ports',
            'compat-title': 'Compatibility: browsers and systems',
            'compat-col-where': 'Where',
            'compat-col-build': 'Build and download',
            'compat-col-usb': 'Save to ESTRATO',
            'compat-row-chrome': '<strong>Chrome, Edge or Opera</strong> on a computer: Windows 10/11, macOS, Linux or ChromeOS',
            'compat-row-firefox': '<strong>Firefox</strong> on a computer',
            'compat-row-safari': '<strong>Safari</strong> (Mac)',
            'compat-row-android': '<strong>Chrome on Android</strong> (with a USB OTG adapter)',
            'compat-row-ios': '<strong>iPhone and iPad</strong> (any browser)',
            'compat-col-test': 'Test (MIDI)',
            'compat-note-test': 'The <strong>Test</strong> tab uses <em>Web MIDI</em>, which desktop Firefox (asks for permission) and Chrome on Android also have. Safari, iPhone and iPad do not.',
            'board-help-test': 'Press ESTRATO\'s footswitches: the LEDs light up here as on the unit, and each switch that responds gets a ✓.',
            't-role-pc': 'picks the preset',
            'compat-no': 'No',
            'compat-note-why': 'To talk to ESTRATO over USB the page uses <em>Web Serial</em>, which for now only desktop Chrome, Edge and Opera have (version 89 or later; keep them up to date). No drivers or programs to install.',
            'compat-note-file': 'In a browser that cannot connect you can build the configuration, download the <code>config.txt</code> and later open it in Chrome or Edge on a computer to save it.',
            'compat-note-midi': 'This is only for <em>setting up</em>. For <em>playing</em>, ESTRATO works as a driverless USB MIDI controller on Windows, macOS, Linux and iPad, with any software or browser.',
            'compat-note-linux': 'On Linux, if the port does not show up or you get a permission error, add your user to the <code>dialout</code> group (or <code>uucp</code>, depending on the distribution) and log in again.',
            'compat-you-ok': 'Your browser: can connect ✓',
            'compat-you-no': 'Your browser: build and download only',
            'mode-edit': 'Edit',
            'mode-test': 'Test',
            't-title': 'Test ESTRATO',
            't-help': 'Press the footswitches and move the pedals: here you see live what ESTRATO sends over MIDI, just as your software receives it. To tell which switch it was, the configuration on screen is used.',
            't-help-noserial': 'Tip: connect ESTRATO above (or read its configuration) so the test uses the board\'s real configuration.',
            't-device': 'MIDI input',
            't-start': 'Start listening',
            't-asking': 'Asking for permission to use MIDI…',
            't-listening': 'Listening to {0}',
            't-no-input': 'ESTRATO is not found as a MIDI input. Is it plugged in over USB?',
            't-choose': 'Choose the ESTRATO input (usually called "ESTRATO01").',
            't-denied': 'The browser did not allow MIDI. Click the lock icon next to the address, allow "MIDI devices" and try again.',
            't-busy': 'Could not open {0}: another program is using it. On Windows only one program at a time can use a MIDI input: close your DAW or disable ESTRATO01 in its preferences and try again.',
            't-unsupported': 'This browser has no Web MIDI. To test, use Chrome, Edge or Opera (computer or Android) or desktop Firefox.',
            't-reset': 'Restart the test',
            't-switches': 'Footswitches that responded',
            't-unassigned': 'No function in any bank (they send no MIDI, cannot be tested here): {0}.',
            't-pedals': 'Expression pedals',
            't-exp-off': 'off in the configuration',
            't-exp-wait': 'move the pedal from end to end',
            't-min': 'minimum',
            't-max': 'maximum',
            't-log': 'Received messages',
            't-log-empty': 'Nothing yet. Press a footswitch.',
            't-total': '{0} messages',
            't-role-on': 'turns on',
            't-role-off': 'turns off',
            't-role-step': 'changes preset',
            't-role-note-on': 'plays',
            't-role-note-off': 'releases',
            't-long': '(hold)',
            't-or': ' or ',
            't-nomatch': 'does not match the configuration on screen',
            't-bank-guess': '→ bank {0}',
            't-note': 'Note {0}',
            't-note-off': 'Note {0} off',
            't-vel': 'vel {0}',
            't-ch': 'channel {0}',
            't-sent': '→ sent to ESTRATO',
            't-sent-none': 'no switch follows it',
            's-title': 'Send to ESTRATO',
            's-help': 'Act as your software: send a CC or a Program Change to the controller. With firmware 0.10.0 or later, ESTRATO\'s LEDs follow it (the toggles that send that CC and the switch with that PC), and you see the same here.',
            's-type': 'Message',
            's-channel': 'Channel',
            's-number-cc': 'CC number',
            's-number-pc': 'Program',
            's-value': 'Value',
            's-from': 'Copy from a footswitch',
            's-send': 'Send',
            's-output': 'MIDI output',
            's-no-output': 'ESTRATO\'s MIDI output was not found (usually called "ESTRATO01").',
            's-error': 'Could not send through {0}: {1}',
            'st-off': 'Not connected',
            'st-off-sub': 'You can build a configuration and download it. Plug ESTRATO in over USB to read and save.',
            'st-nosupport-sub': 'Build the configuration and download it; use Chrome or Edge to send it.',
            'st-connecting': 'Connecting…',
            'st-on': 'ESTRATO connected',
            'st-on-sub': 'Firmware {0}. What you see is the controller\'s configuration.',
            'st-on-sub-edit': 'Firmware {0}.',
            'dirty': 'You have changes that are not in ESTRATO yet. Press <strong>Save to ESTRATO</strong> to send them.',
            'global-btn': 'General settings',
            'board-help': 'Tap a footswitch or a pedal to choose what it does. Switches are laid out as on the unit: FS1–FS3 on top, FS4–FS6 below.',
            'bank': 'Bank {0}',
            'add-bank': '+ Bank',
            'remove-bank': 'Remove bank {0}',
            'confirm-remove-bank': 'Remove bank {0}? Its settings will be lost.',
            'bank-hint-noswitch': 'To change banks with your foot, set a footswitch to "Next bank" or "Go to a bank", and tick "Same in all banks" to have it everywhere.',
            'bank-hint': 'Each bank has its own 6 footswitches. Expression pedals and general settings are shared by all banks.',
            'fs': 'FS{0}',
            'long-badge': '+ hold',
            'nothing': 'No function',
            'tap-to-set': '+ Assign',
            'f-cc-toggle': 'Effect on/off',
            'f-cc-momentary': 'Momentary effect',
            'f-cc-trigger': 'One shot',
            'f-note': 'Note {0}',
            'f-pc': 'Preset {0}',
            'f-pcup': 'Next preset',
            'f-pcdown': 'Previous preset',
            'f-bank': 'Go to bank {0}',
            'f-bankup': 'Next bank',
            'f-bankdown': 'Previous bank',
            'cc-name-1': 'Modulation',
            'cc-name-7': 'Volume',
            'cc-name-11': 'Expression',
            'jump-label': 'Edit another',
            'savebar': 'You have unsaved changes.',
            'cc-free': 'Use a free CC ({0})',
            'cc-shared': 'Heads up: {0} also uses CC {1} in this bank; they turn on and off together.',
            'sum-long-none': 'When held, it does nothing (it responds instantly).',
            'seconds': '{0} s',
            'exp-graph': 'What it sends for each pedal position',
            'exp-graph-x0': 'heel',
            'exp-graph-x1': 'toe',
            'exp': 'EXP{0}',
            'exp-off': 'off',
            'name': 'Name (optional)',
            'name-ph': 'e.g. Drive, Delay',
            'tab-short': 'On press',
            'tab-long': 'On hold',
            'long-help': 'A second function when you hold the switch down for {0} (change it in General settings). If unused, the switch responds instantly.',
            'same-all': 'Same in all banks',
            'same-all-help': 'What you choose here applies to all {0} banks.',
            'what': 'What does it do?',
            'type-none': 'Nothing (no function)',
            'type-cc': 'Turn an effect on / off (CC)',
            'type-pc': 'Pick a preset (PC)',
            'type-pcup': 'Next preset (PC +1)',
            'type-pcdown': 'Previous preset (PC −1)',
            'type-note': 'Play a note',
            'type-bank': 'Go to an ESTRATO bank',
            'type-bankup': 'Next ESTRATO bank',
            'type-bankdown': 'Previous ESTRATO bank',
            'msg-n': 'Message {0}',
            'add-msg': '+ Also send another message',
            'add-msg-help': 'One press can send up to 4 messages, in order (e.g. an amp preset and an effect).',
            'remove': 'Remove',
            'cc-number': 'CC number',
            'cc-help': 'The number your software or device assigns to that effect (MIDI Learn).',
            'pc-number': 'Program number',
            'pc-help': 'From 0 to 127. Many devices count from 1: their preset 1 is program 0.',
            'note-number': 'Note',
            'velocity': 'Velocity',
            'value-on': 'Value when on',
            'value-off': 'Value when off',
            'channel': 'MIDI channel',
            'channel-global': 'The general one ({0})',
            'advanced': 'More options',
            'range-min': 'From program',
            'range-max': 'To program',
            'wrap': 'At the end, go back to the start',
            'range-help': 'Steps forward or back from the last preset sent. The first one sent is the "from".',
            'bank-target': 'Bank',
            'bank-missing': 'Bank {0} does not exist yet: this switch will do nothing until you add it.',
            'bank-help': 'Switches all 6 footswitches to the other bank. Sends no MIDI.',
            'bankstep-help': 'Moves to the next or previous bank (wraps from the last to the first). Sends no MIDI.',
            'mode': 'How does it respond?',
            'mode-toggle': 'Toggle',
            'mode-toggle-d': 'One press turns it on, the next turns it off. The LED shows whether it is on.',
            'mode-momentary': 'While pressed',
            'mode-momentary-d': 'On when you press, off when you release.',
            'mode-trigger': 'One shot',
            'mode-trigger-d': 'Sends the same thing on every press.',
            'summary': 'Summary',
            'sum-none': 'Does nothing.',
            'sum-cc-toggle': 'turns CC {0} on and off',
            'sum-cc-momentary': 'turns CC {0} on while pressed',
            'sum-cc-trigger': 'sends CC {0} (value {1})',
            'sum-note-toggle': 'plays note {0} and releases it on the next press',
            'sum-note-momentary': 'plays note {0} while pressed',
            'sum-note-trigger': 'plays note {0}',
            'sum-pc': 'picks preset {0}',
            'sum-pcup': 'goes to the next preset ({0}–{1})',
            'sum-pcdown': 'goes to the previous preset ({0}–{1})',
            'sum-bank': 'goes to bank {0}',
            'sum-bankup': 'goes to the next bank',
            'sum-bankdown': 'goes to the previous bank',
            'sum-ch': ' (channel {0})',
            'sum-short': 'On press, it ',
            'sum-long': 'On hold, it ',
            'and': ' and ',
            'global-title': 'General settings',
            'global-help': 'They apply to all banks.',
            'g-channel': 'General MIDI channel',
            'g-channel-help': 'Used by every message that does not pick another channel.',
            'g-longtime': 'Hold time',
            'g-longtime-help': 'How long a switch must be held down for its second function.',
            'g-pcreset': 'When picking a preset, turn off the effects on that channel',
            'g-pcreset-help': 'Useful if every preset starts with effects off: the LEDs turn off by themselves (nothing is sent).',
            'exp-title': 'Expression pedal {0}',
            'exp-help': 'An expression pedal with a TRS (stereo) cable. It sends a CC that follows the pedal.',
            'exp-enabled': 'Use this input',
            'exp-cc': 'CC number',
            'exp-cc-help': 'Tap a common one or type the number your software uses.',
            'exp-min': 'Minimum value',
            'exp-max': 'Maximum value',
            'exp-curve': 'Response',
            'curve-linear': 'Even (linear)',
            'curve-soft': 'Gentle at first',
            'curve-hard': 'Fast at first',
            'curve-linear-d': 'Rises evenly along the whole travel.',
            'curve-soft-d': 'More control near the heel.',
            'curve-hard-d': 'Rises quickly, finer near the toe.',
            'exp-invert': 'Reverse the direction',
            'file-title': 'File',
            'file-body': 'Save your configuration on your computer as a backup or to share it. It is a text file (<code>config.txt</code>) that can also be edited by hand: the format is in the manual.',
            'download': 'Download config.txt',
            'open': 'Open file',
            'factory': 'Factory settings',
            'confirm-factory': 'Go back to the factory settings? This replaces what is on screen (nothing changes in ESTRATO until you save).',
            'see-text': 'See the configuration as text',
            'manual-link': 'User manual',
            'file-header': 'ESTRATO #01 - configuration made with amatista-efectos.online/estrato-config.html',
            'file-common': 'Same in all banks',
            'open-errors-title': 'The file has errors',
            'open-errors-body': 'It was not loaded. Fix these lines and open it again:',
            'open-ok': 'File loaded: {0}. Check it and press Save to ESTRATO.',
            'close': 'Close',
            'ok': 'Done',
            'retry': 'Try again',
            'm-connect-fail': 'Could not connect',
            'm-connect-busy': 'The port is in use by another program (for example the Arduino IDE serial monitor or the configuration tool). Close it and try again.',
            'm-connect-noanswer': 'ESTRATO did not answer. Unplug it, plug it back in and try again.',
            'm-connect-other': 'Details: {0}',
            'm-old-fw': 'Old firmware',
            'm-old-fw-body': 'Your ESTRATO has firmware {0}. This configurator needs version 0.9.0 or later. You can build a configuration and download it, but saving it requires a firmware update (write to us and we will help).',
            'm-not-estrato': 'That device does not look like an ESTRATO',
            'm-not-estrato-body': 'It answered something unexpected. Choose the ESTRATO port (usually called "ESTRATO01", "Arduino" or "usbmodem").',
            'm-reading': 'Reading the configuration…',
            'm-checking': 'Checking the configuration…',
            'm-checking-body': 'ESTRATO checks it before saving. Nothing has changed yet.',
            'm-saving': 'Saving to ESTRATO…',
            'm-saving-body': 'Do not unplug it. It can take a few seconds.',
            'm-saved': 'Saved!',
            'm-saved-body': 'ESTRATO is now using the new configuration and keeps it even when unplugged.',
            'm-saved-warn': 'Warnings from ESTRATO (it still works):',
            'm-check-errors': 'ESTRATO found errors',
            'm-check-errors-body': 'Nothing changed in the controller. Please check:',
            'm-err-line': '{0}: {1}',
            'm-save-fail': 'Could not save',
            'm-save-partial': 'The transfer was cut halfway: ESTRATO kept part of it. Press Save to ESTRATO again.',
            'm-save-factory': 'ESTRATO received something different from what it had checked and, to be safe, went back to the factory settings. Press Save again.',
            'm-save-eeprom': 'ESTRATO could not write its memory. Try again; if it keeps happening, write to us.',
            'm-timeout': 'ESTRATO stopped answering. Check the cable and plug it in again.',
            'm-lost': 'ESTRATO was disconnected',
            'm-lost-body': 'The USB connection was lost. Your changes are still on screen: connect it again to save them.',
            'm-verify-fail': 'It was saved, but reading it back does not fully match. Press Read from ESTRATO to see what it has.',
            'm-local-errors': 'The configuration has a problem',
            'm-read-unsaved': 'You have changes not saved to ESTRATO. Replace them with what the controller has?',
            'm-unsaved-leave': 'You have changes not saved to ESTRATO.',
            'where-global': 'General settings',
            'where-sw': 'Bank {0}, FS{1}',
            'where-long': 'Bank {0}, FS{1} (hold)',
            'where-line': 'Line {0}',
            'e-ERR_BAD_RANGE': '"from" is greater than "to"',
            'e-ERR_UNKNOWN_KEY': 'unknown control',
            'e-ERR_BAD_TYPE': 'expected CC, PC, NOTE, BANK or OFF',
            'e-ERR_EXP_NOT_CC': 'expression pedals only send CC',
            'e-ERR_MISSING_NUMBER': 'a number is missing',
            'e-ERR_NOT_A_NUMBER': 'not a number',
            'e-ERR_OUT_OF_RANGE': 'value out of range (0–127, channel 1–16, bank 1–4, time 200–3000)',
            'e-ERR_MISSING_VALUE': 'an option is missing its value',
            'e-ERR_UNKNOWN_OPTION': 'unknown option',
            'e-ERR_BAD_CURVE': 'the curve must be LINEAR, SOFT or HARD',
            'e-ERR_BAD_ONOFF': 'expected ON or OFF',
            'e-ERR_TOO_MANY_MSGS': 'at most 4 messages per press',
            'e-ERR_TWO_STEPS': 'only one "next/previous preset" per press',
            'e-ERR_MODE_CONFLICT': 'one press has a single mode',
            'e-ERR_OFF_ALONE': '"no function" cannot be combined with other messages',
            'e-ERR_TWO_BANKS': 'only one bank change per press',
            'e-ERR_BANK_SECTION': 'BANK n only in a file',
            'e-ERR_LINE_TOO_LONG': 'line too long (160 characters at most)',
            'e-WARN_MODE_IGNORED': 'the mode (toggle, momentary, trigger) only affects CC and notes',
            'e-WARN_KNOB_OBSOLETE': 'KNOB no longer exists (use EXP2): ignored',
            'notes': ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
        }
    };

    let lang = 'es';
    function t(key, ...args) {
        const s = (T[lang] && T[lang][key]) ?? T.es[key] ?? key;
        return typeof s === 'string' ? s.replace(/\{(\d)\}/g, (_, i) => String(args[i])) : s;
    }

    // ---------------------------------------------------------------
    // Estado
    // ---------------------------------------------------------------
    const state = {
        cfg: F.factoryConfig(),
        common: new Array(2 * NUM_SW).fill(false),   // slot -> igual en todos los bancos
        labels: [[]],                                 // labels[banco][switch]
        bank: 0,
        mode: 'edit',         // edit | test
        midi: { access: null, input: null, status: 'idle', error: null, inputs: [], outputs: [], output: null, sendError: null },
        send: { type: 'CC', channel: 0, number: 80, value: 127 },   // canal 0 = el global
        sel: { kind: 'sw', index: 0, long: false },   // kind: sw | exp | global
        deviceText: null,     // lo que tiene el controlador (para saber si hay cambios)
        link: null,
        fw: null
    };

    function el(tag, attrs, ...children) {
        const e = document.createElement(tag);
        for (const [k, v] of Object.entries(attrs || {})) {
            if (v === undefined || v === null || v === false) continue;
            if (k === 'class') e.className = v;
            else if (k === 'html') e.innerHTML = v;
            else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
            else if (v === true) e.setAttribute(k, '');
            else e.setAttribute(k, v);
        }
        for (const c of children.flat()) {
            if (c === null || c === undefined || c === false) continue;
            e.append(c instanceof Node ? c : document.createTextNode(String(c)));
        }
        return e;
    }
    const $ = (id) => document.getElementById(id);

    function deviceLines() { return F.formatFile(state.cfg, { common: state.common }); }

    function fileLines() {
        return F.formatFile(state.cfg, {
            common: state.common, labels: state.labels,
            header: [t('file-header')], commonComment: t('file-common')
        });
    }

    function isDirty() { return state.deviceText !== null && configKey() !== state.deviceText; }
    function configKey() { return F.formatShow(state.cfg).join('\n'); }

    function persist() {
        try {
            localStorage.setItem(STORE_KEY, JSON.stringify({ cfg: state.cfg, common: state.common, labels: state.labels }));
        } catch (e) { /* sin almacenamiento */ }
    }

    function restore() {
        try {
            const s = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
            if (!s || !s.cfg || !Array.isArray(s.cfg.banks)) return;
            // Se valida pasando por el formato: si algo no cuadra, se descarta.
            const p = F.parseFile(F.formatFile(s.cfg, { common: s.common }).join('\n'));
            if (p.errors.length) return;
            state.cfg = p.config;
            state.common = (s.common || []).slice(0, 2 * NUM_SW).map(Boolean);
            while (state.common.length < 2 * NUM_SW) state.common.push(false);
            state.labels = state.cfg.banks.map((_, b) => ((s.labels || [])[b] || []).slice(0, NUM_SW).map(x => String(x || '').slice(0, 24)));
        } catch (e) { /* borrador dañado: se ignora */ }
    }

    // Un cambio del usuario: guardar borrador y redibujar.
    function changed(opts) {
        persist();
        render(opts);
    }

    function currentBank() { return state.cfg.banks[state.bank]; }

    function getAction(slot) { return F.slotOf(currentBank(), slot); }

    // Escribe la acción en el banco actual (o en todos si el slot es común).
    function setAction(slot, a) {
        const banks = state.common[slot] && state.cfg.banks.length > 1 ? state.cfg.banks : [currentBank()];
        for (const b of banks) {
            if (slot < NUM_SW) b.sw[slot] = F.clone(a); else b.long[slot - NUM_SW] = F.clone(a);
        }
    }

    function selSlot() { return state.sel.index + (state.sel.long ? NUM_SW : 0); }

    // ---------------------------------------------------------------
    // Descripciones en palabras
    // ---------------------------------------------------------------
    function noteName(n) {
        const names = t('notes');
        return names[n % 12] + (Math.floor(n / 12) - 1) + ' (' + n + ')';
    }

    function describeMsg(a, m) {
        const ch = m.channel ? t('sum-ch', m.channel) : '';
        switch (m.type) {
            case CC:
                if (a.mode === 'TRIGGER') return t('sum-cc-trigger', m.number, m.on) + ch;
                return t(a.mode === 'MOMENTARY' ? 'sum-cc-momentary' : 'sum-cc-toggle', m.number) + ch;
            case NOTE:
                return t('sum-note-' + a.mode.toLowerCase(), noteName(m.number)) + ch;
            case PC: return t('sum-pc', m.number) + ch;
            case PC_UP: return t('sum-pcup', a.rangeMin, a.rangeMax) + ch;
            case PC_DOWN: return t('sum-pcdown', a.rangeMin, a.rangeMax) + ch;
            case BANK: return t('sum-bank', m.number + 1);
            case BANK_STEP: return t(m.number ? 'sum-bankup' : 'sum-bankdown');
            default: return '?';
        }
    }

    function describe(a, isLong) {
        if (!a.msgs.length) return t('sum-none');
        const parts = a.msgs.map(m => describeMsg(a, m));
        const last = parts.pop();
        const body = parts.length ? parts.join(', ') + t('and') + last : last;
        return t(isLong ? 'sum-long' : 'sum-short') + body + '.';
    }

    // Texto corto para el footswitch en la pedalera.
    function shortText(a) {
        if (!a.msgs.length) return t('nothing');
        return a.msgs.map(m => {
            switch (m.type) {
                case CC: return 'CC ' + m.number;
                case NOTE: return noteName(m.number).split(' ')[0];
                case PC: return 'PC ' + m.number;
                case PC_UP: return 'PC +1';
                case PC_DOWN: return 'PC −1';
                case BANK: return t('bank', m.number + 1);
                case BANK_STEP: return m.number ? t('bank', '+1') : t('bank', '−1');
                default: return '?';
            }
        }).join(' + ');
    }

    // Nombre en palabras para la pedalera (el primer mensaje manda).
    function friendlyText(a) {
        if (!a.msgs.length) return t('nothing');
        const m = a.msgs[0];
        switch (m.type) {
            case CC: return t('f-cc-' + a.mode.toLowerCase());
            case NOTE: return t('f-note', noteName(m.number).split(' ')[0]);
            case PC: return t('f-pc', m.number);
            case PC_UP: return t('f-pcup');
            case PC_DOWN: return t('f-pcdown');
            case BANK: return t('f-bank', m.number + 1);
            case BANK_STEP: return t(m.number ? 'f-bankup' : 'f-bankdown');
            default: return '?';
        }
    }

    // "Expresión (CC 11)" para los CC conocidos; si no, "CC n".
    function ccName(n) {
        const k = 'cc-name-' + n;
        const v = t(k);
        return v !== k ? v + ' · CC ' + n : 'CC ' + n;
    }

    function secondsText(ms) {
        return t('seconds', (ms / 1000).toLocaleString(lang === 'es' ? 'es' : 'en', { maximumFractionDigits: 2 }));
    }

    // ---------------------------------------------------------------
    // Dibujo
    // ---------------------------------------------------------------
    function render(opts) {
        opts = opts || {};
        renderStatic();
        renderStatus();
        renderModeBar();
        renderBanks();
        renderBoard();
        if (!opts.keepPanel) renderPanel();
        $('ec-text').textContent = fileLines().join('\n') + '\n';
        $('ec-dirty').hidden = !isDirty();
    }

    function renderStatic() {
        document.querySelectorAll('[data-ec]').forEach(n => {
            const v = t(n.getAttribute('data-ec'));
            if (typeof v === 'string' && v !== n.getAttribute('data-ec')) n.innerHTML = v;
        });
    }

    function renderStatus() {
        const supported = 'serial' in navigator;
        const on = !!state.link;
        $('ec-unsupported').hidden = supported;
        const you = $('ec-compat-you');
        you.textContent = t(supported ? 'compat-you-ok' : 'compat-you-no');
        you.classList.toggle('no', !supported);
        $('ec-dot').className = 'ec-dot' + (on ? ' on' : '');
        $('ec-status-title').textContent = on ? t('st-on') : t('st-off');
        $('ec-status-sub').textContent = on
            ? t(isDirty() ? 'st-on-sub-edit' : 'st-on-sub', state.fw || '?')
            : t(supported ? 'st-off-sub' : 'st-nosupport-sub');
        $('ec-connect').hidden = on || !supported;
        $('ec-allports').hidden = on || !supported;
        $('ec-read').hidden = !on;
        $('ec-save').hidden = !on;
        $('ec-disconnect').hidden = !on;
        $('ec-save').classList.toggle('ec-pulse', isDirty());
        $('ec-savebar').hidden = !(on && isDirty() && state.mode === 'edit');
        document.body.classList.toggle('has-savebar', !$('ec-savebar').hidden);
    }

    function renderBanks() {
        const box = $('ec-banks');
        box.innerHTML = '';
        const n = state.cfg.banks.length;
        state.cfg.banks.forEach((_, b) => {
            const active = state.cfg.activeBank === b && state.link;
            box.append(el('button', {
                class: 'ec-bank' + (b === state.bank ? ' is-sel' : ''), role: 'tab',
                'aria-selected': b === state.bank ? 'true' : 'false',
                onclick: () => { state.bank = b; monitor.bank = b; render(); }
            }, t('bank', b + 1), active ? el('span', { class: 'ec-bank-live', title: 'active' }) : null));
        });
        if (state.mode === 'test') { $('ec-bank-hint').hidden = true; return; }
        if (n < F.MAX_BANKS) {
            box.append(el('button', { class: 'ec-bank ec-bank-add', onclick: addBank }, t('add-bank')));
        }
        if (n > 1) {
            box.append(el('button', {
                class: 'ec-bank-remove', title: t('remove-bank', n), 'aria-label': t('remove-bank', n),
                onclick: removeBank
            }, '×'));
        }
        const hint = $('ec-bank-hint');
        if (n > 1) {
            const anyBank = state.cfg.banks.some(bk => [...bk.sw, ...bk.long].some(a => F.bankMsg(a)));
            hint.hidden = false;
            hint.textContent = anyBank ? t('bank-hint') : t('bank-hint-noswitch');
            hint.classList.toggle('ec-hint-warn', !anyBank);
        } else {
            hint.hidden = true;
        }
    }

    function addBank() {
        // El banco nuevo empieza como copia del que se está viendo.
        state.cfg.banks.push(F.clone(currentBank()));
        state.labels.push((state.labels[state.bank] || []).slice());
        state.bank = state.cfg.banks.length - 1;
        changed();
    }

    function removeBank() {
        const n = state.cfg.banks.length;
        if (!confirm(t('confirm-remove-bank', n))) return;
        state.cfg.banks.pop();
        state.labels.length = Math.min(state.labels.length, n - 1);
        if (state.bank >= n - 1) state.bank = n - 2;
        if (state.cfg.activeBank >= n - 1) state.cfg.activeBank = 0;
        changed();
    }

    function renderBoard() {
        const sw = $('ec-switches');
        sw.innerHTML = '';
        for (let i = 0; i < NUM_SW; i++) {
            const a = currentBank().sw[i];
            const long = currentBank().long[i];
            const label = (state.labels[state.bank] || [])[i];
            if (state.mode === 'test') { sw.append(testSwitch(i, a, long, label)); continue; }
            const sel = state.sel.kind === 'sw' && state.sel.index === i;
            // En Editar los LEDs quedan apagados: el estado de los efectos se ve en Probar.
            const tech = a.msgs.length ? shortText(a) : t('tap-to-set');
            const name = label || friendlyText(a);
            sw.append(el('button', {
                class: 'ec-fs' + (sel ? ' is-sel' : '') + (a.msgs.length ? '' : ' is-empty'),
                'data-fs': i + 1,
                onclick: () => selectSw(i)
            },
                el('span', { class: 'ec-led' }),
                el('span', { class: 'ec-fs-num' }, t('fs', i + 1)),
                el('span', { class: 'ec-fs-name' }, name),
                el('span', { class: 'ec-fs-sub' }, tech === name ? '' : tech),
                long.msgs.length ? el('span', { class: 'ec-fs-long' }, t('long-badge')) : null,
                el('span', { class: 'ec-fs-cap' })
            ));
        }
        const ex = $('ec-exps');
        ex.innerHTML = '';
        state.cfg.exp.forEach((e, i) => {
            if (state.mode === 'test') { ex.append(testExp(i, e)); return; }
            const sel = state.sel.kind === 'exp' && state.sel.index === i;
            ex.append(el('button', {
                class: 'ec-exp' + (sel ? ' is-sel' : '') + (e.enabled ? '' : ' is-off'),
                onclick: () => selectExp(i)
            }, el('span', { class: 'ec-jack' }), el('span', { class: 'ec-exp-name' }, t('exp', i + 1)),
                el('span', { class: 'ec-exp-sub' }, e.enabled ? ccName(e.cc) : t('exp-off'))));
        });
        $('ec-global-btn').classList.toggle('is-sel', state.sel.kind === 'global');
        $('ec-global-btn').hidden = state.mode === 'test';
    }

    function selectSw(i) { state.sel = { kind: 'sw', index: i, long: false }; render(); focusPanel(); }
    function selectExp(i) { state.sel = { kind: 'exp', index: i }; render(); focusPanel(); }
    function selectGlobal() { state.sel = { kind: 'global' }; render(); focusPanel(); }

    function focusPanel() {
        const p = $('ec-panel');
        if (window.innerWidth < 900) p.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    // --- Controles de formulario ---
    function numField(label, value, min, max, onchange, help, extra) {
        const id = 'f' + Math.random().toString(36).slice(2, 8);
        const input = el('input', { type: 'number', id, min, max, value, inputmode: 'numeric' });
        input.addEventListener('change', () => {
            let v = parseInt(input.value, 10);
            if (isNaN(v)) v = min;
            v = Math.max(min, Math.min(max, v));
            input.value = v;
            onchange(v);
        });
        return el('div', { class: 'ec-field' },
            el('label', { for: id }, label),
            el('div', { class: 'ec-field-row' }, input, extra || null),
            help ? el('small', {}, help) : null);
    }

    function selectField(label, value, options, onchange, help) {
        const id = 'f' + Math.random().toString(36).slice(2, 8);
        const s = el('select', { id });
        for (const o of options) {
            const opt = el('option', { value: o.value, disabled: o.disabled }, o.label);
            if (String(o.value) === String(value)) opt.selected = true;
            s.append(opt);
        }
        s.addEventListener('change', () => onchange(s.value));
        return el('div', { class: 'ec-field' }, el('label', { for: id }, label), s, help ? el('small', {}, help) : null);
    }

    function checkField(label, checked, onchange, help) {
        const input = el('input', { type: 'checkbox' });
        input.checked = !!checked;
        input.addEventListener('change', () => onchange(input.checked));
        return el('label', { class: 'ec-check' }, input, el('span', {}, label, help ? el('small', {}, help) : null));
    }

    // Botones de un toque con valores típicos.
    function chips(items, current, onpick) {
        return el('div', { class: 'ec-quick' }, items.map(it => el('button', {
            type: 'button', class: 'ec-quick-btn' + (it.value === current ? ' is-sel' : ''),
            onclick: () => onpick(it.value)
        }, it.label)));
    }

    // CC que usan los otros switches (todos los bancos) y los pedales.
    function usedCcs(exceptSlot) {
        const used = new Set(state.cfg.exp.filter(e => e.enabled).map(e => e.cc));
        state.cfg.banks.forEach((bk, b) => [...bk.sw, ...bk.long].forEach((a, s) => {
            if (b === state.bank && s === exceptSlot) return;
            a.msgs.forEach(m => { if (m.type === CC) used.add(m.number); });
        }));
        return used;
    }

    function freeCc(exceptSlot) {
        const used = usedCcs(exceptSlot);
        for (let n = 80; n < 128; n++) if (!used.has(n)) return n;
        for (let n = 20; n < 80; n++) if (!used.has(n)) return n;
        return null;
    }

    // Otros switches de este banco que envían el mismo CC.
    function sharedCc(exceptSlot, number) {
        const out = [];
        [...currentBank().sw, ...currentBank().long].forEach((a, s) => {
            if (s === exceptSlot || !a.msgs.some(m => m.type === CC && m.number === number)) return;
            const name = t('fs', (s % NUM_SW) + 1) + (s >= NUM_SW ? ' ' + t('t-long') : '');
            if (!out.includes(name)) out.push(name);
        });
        return out;
    }

    function channelOptions() {
        const o = [{ value: 0, label: t('channel-global', state.cfg.channel) }];
        for (let c = 1; c <= 16; c++) o.push({ value: c, label: String(c) });
        return o;
    }

    function renderPanel() {
        const p = $('ec-panel');
        p.innerHTML = '';
        if (state.mode === 'test') { p.append(testPanel()); renderLive(); }
        else {
            p.append(jumpBar());
            if (state.sel.kind === 'global') p.append(globalPanel());
            else if (state.sel.kind === 'exp') p.append(expPanel(state.sel.index));
            else p.append(switchPanel(state.sel.index));
        }
    }

    // En pantallas angostas la pedalera queda arriba, fuera de vista: esta fila
    // permite pasar a otro switch o pedal sin volver a subir (CSS la oculta en escritorio).
    function jumpBar() {
        const s = state.sel;
        const b = (label, full, isSel, fn, extra) => el('button', {
            type: 'button', class: 'ec-jump-btn' + (isSel ? ' is-sel' : '') + (extra || ''),
            'aria-label': full, title: full, onclick: fn
        }, label);
        return el('nav', { class: 'ec-jump', 'aria-label': t('jump-label') },
            el('span', { class: 'ec-jump-group' }, el('span', { class: 'ec-jump-tag' }, 'FS'),
                Array.from({ length: NUM_SW }, (_, i) => b(String(i + 1), t('fs', i + 1), s.kind === 'sw' && s.index === i,
                    () => selectSw(i), currentBank().sw[i].msgs.length ? '' : ' is-empty'))),
            el('span', { class: 'ec-jump-group' }, el('span', { class: 'ec-jump-tag' }, 'EXP'),
                state.cfg.exp.map((e, i) => b(String(i + 1), t('exp', i + 1), s.kind === 'exp' && s.index === i,
                    () => selectExp(i), e.enabled ? '' : ' is-empty'))),
            b('⚙', t('global-title'), s.kind === 'global', selectGlobal, ' ec-jump-gear'));
    }

    function globalPanel() {
        const c = state.cfg;
        return el('div', {},
            el('h2', { class: 'ec-panel-title' }, t('global-title')),
            el('p', { class: 'ec-panel-help' }, t('global-help')),
            selectField(t('g-channel'), c.channel,
                Array.from({ length: 16 }, (_, i) => ({ value: i + 1, label: String(i + 1) })),
                v => { c.channel = Number(v); changed(); }, t('g-channel-help')),
            longTimeField(c),
            checkField(t('g-pcreset'), c.pcReset, v => { c.pcReset = v; changed(); }, t('g-pcreset-help'))
        );
    }

    function longTimeField(c) {
        const id = 'f' + Math.random().toString(36).slice(2, 8);
        const out = el('output', { class: 'ec-range-val', for: id }, secondsText(c.longMs));
        const r = el('input', { type: 'range', id, min: F.LONG_MS_MIN, max: F.LONG_MS_MAX, step: 50, value: c.longMs });
        r.addEventListener('input', () => { out.textContent = secondsText(Number(r.value)); });
        r.addEventListener('change', () => { c.longMs = Number(r.value); changed(); });
        return el('div', { class: 'ec-field' },
            el('label', { for: id }, t('g-longtime')),
            el('div', { class: 'ec-field-row ec-range' }, r, out),
            el('div', { class: 'ec-range-ends' }, el('span', {}, secondsText(F.LONG_MS_MIN)), el('span', {}, secondsText(F.LONG_MS_MAX))),
            el('small', {}, t('g-longtime-help')));
    }

    // Misma cuenta que el firmware (analog.cpp): invertir, curva, rango de salida.
    function expValue(e, x) {
        if (e.invert) x = 1 - x;
        if (e.curve === 'SOFT') x = x * x;
        else if (e.curve === 'HARD') x = Math.sqrt(x);
        return e.outMin + x * (e.outMax - e.outMin);
    }

    const SVG = 'http://www.w3.org/2000/svg';
    function svg(tag, attrs, ...kids) {
        const n = document.createElementNS(SVG, tag);
        for (const [k, v] of Object.entries(attrs || {})) n.setAttribute(k, v);
        for (const c of kids) n.append(c);
        return n;
    }

    function curvePath(e, w, h, pad) {
        const pts = [];
        for (let k = 0; k <= 48; k++) {
            const x = k / 48;
            pts.push((pad + x * w).toFixed(1) + ',' + (pad + h - expValue(e, x) / 127 * h).toFixed(1));
        }
        return 'M' + pts.join(' L');
    }

    // Icono chico para elegir la curva.
    function curveIcon(curve) {
        return svg('svg', { viewBox: '0 0 40 28', class: 'ec-curve-icon', 'aria-hidden': 'true' },
            svg('path', { d: curvePath({ curve, invert: false, outMin: 0, outMax: 127 }, 32, 20, 4) }));
    }

    // Gráfico: posición del pedal (talón → punta) contra el valor que envía.
    function expGraph(e) {
        const W = 260, H = 110, L = 30, T = 8, B = 20;
        const w = W - L - 8, h = H - T - B;
        const y = (v) => T + h - v / 127 * h;
        const pts = [];
        for (let k = 0; k <= 64; k++) pts.push((L + k / 64 * w).toFixed(1) + ',' + y(expValue(e, k / 64)).toFixed(1));
        const txt = (x, yy, s, anchor) => svg('text', { x, y: yy, 'text-anchor': anchor || 'middle' }, s);
        return el('figure', { class: 'ec-graph' },
            svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': t('exp-graph') },
                svg('rect', { x: L, y: T, width: w, height: h, class: 'ec-graph-bg' }),
                svg('line', { x1: L, y1: y(e.outMin), x2: L + w, y2: y(e.outMin), class: 'ec-graph-guide' }),
                svg('line', { x1: L, y1: y(e.outMax), x2: L + w, y2: y(e.outMax), class: 'ec-graph-guide' }),
                svg('polyline', { points: pts.join(' '), class: 'ec-graph-line' }),
                txt(L - 5, y(127) + 4, '127', 'end'), txt(L - 5, y(0) + 3, '0', 'end'),
                txt(L, H - 5, t('exp-graph-x0'), 'start'), txt(L + w, H - 5, t('exp-graph-x1'), 'end')),
            el('figcaption', {}, t('exp-graph')));
    }

    function expPanel(i) {
        const e = state.cfg.exp[i];
        const upd = (fn) => (v) => { fn(v); changed(); };
        const box = el('div', {},
            el('h2', { class: 'ec-panel-title' }, t('exp-title', i + 1)),
            el('p', { class: 'ec-panel-help' }, t('exp-help')),
            checkField(t('exp-enabled'), e.enabled, upd(v => { e.enabled = v; })));
        if (!e.enabled) return box;
        const curves = el('div', { class: 'ec-modes ec-curves', role: 'radiogroup', 'aria-label': t('exp-curve') });
        for (const c of ['LINEAR', 'SOFT', 'HARD']) {
            curves.append(el('button', {
                type: 'button', class: 'ec-mode ec-curve' + (e.curve === c ? ' is-sel' : ''), role: 'radio',
                'aria-checked': e.curve === c ? 'true' : 'false', 'data-curve': c,
                onclick: () => { e.curve = c; changed(); }
            }, curveIcon(c), el('strong', {}, t('curve-' + c.toLowerCase())), el('span', {}, t('curve-' + c.toLowerCase() + '-d'))));
        }
        box.append(
            numField(t('exp-cc'), e.cc, 0, 127, upd(v => { e.cc = v; }), t('exp-cc-help')),
            chips([1, 7, 11].map(n => ({ value: n, label: t('cc-name-' + n) + ' ' + n })), e.cc, upd(v => { e.cc = v; })),
            el('h3', { class: 'ec-h3' }, t('exp-curve')),
            curves,
            checkField(t('exp-invert'), e.invert, upd(v => { e.invert = v; })),
            expGraph(e),
            el('details', { class: 'ec-adv' },
                el('summary', {}, t('advanced')),
                el('div', { class: 'ec-grid2' },
                    numField(t('exp-min'), e.outMin, 0, 127, upd(v => { e.outMin = v; })),
                    numField(t('exp-max'), e.outMax, 0, 127, upd(v => { e.outMax = v; }))),
                selectField(t('channel'), e.channel, channelOptions(), upd(v => { e.channel = Number(v); })))
        );
        return box;
    }

    // Tipo "amigable" de un mensaje (BANK_STEP se divide en +1 / −1)
    function msgKind(m) {
        if (m.type === BANK_STEP) return m.number ? 'BANK_UP' : 'BANK_DOWN';
        return m.type;
    }

    const KINDS = [
        ['CC', 'type-cc'], ['PC', 'type-pc'], ['PC_UP', 'type-pcup'], ['PC_DOWN', 'type-pcdown'],
        ['NOTE', 'type-note'], ['BANK', 'type-bank'], ['BANK_UP', 'type-bankup'], ['BANK_DOWN', 'type-bankdown']
    ];

    function newMessage(kind, old) {
        let m;
        switch (kind) {
            case 'BANK_UP': m = F.message(BANK_STEP, 1); break;
            case 'BANK_DOWN': m = F.message(BANK_STEP, 0); break;
            case 'BANK': m = F.message(BANK, 0); break;
            case 'NOTE': m = F.message(NOTE, 60); break;
            case 'CC': m = F.message(CC, old && (old.type === CC || old.type === PC) ? old.number : 80); break;
            default: m = F.message(kind, old && (old.type === CC || old.type === PC) ? old.number : 0);
        }
        if (old && kind !== 'BANK' && kind !== 'BANK_UP' && kind !== 'BANK_DOWN') m.channel = old.channel || 0;
        return m;
    }

    function switchPanel(i) {
        const isLong = state.sel.long;
        const slot = selSlot();
        const a = F.clone(getAction(slot));
        const multi = state.cfg.banks.length > 1;
        const commit = () => { setAction(slot, a); changed(); };

        const labels = state.labels[state.bank] || (state.labels[state.bank] = []);
        const nameInput = el('input', { type: 'text', maxlength: 24, value: labels[i] || '', placeholder: t('name-ph') });
        nameInput.addEventListener('input', () => {
            const v = nameInput.value.replace(/[#\r\n]/g, '');
            const targets = state.common[i] && multi ? state.cfg.banks.map((_, b) => b) : [state.bank];
            for (const b of targets) (state.labels[b] || (state.labels[b] = []))[i] = v;
            persist();
            renderBoard();
            $('ec-text').textContent = fileLines().join('\n') + '\n';
        });

        const box = el('div', {},
            el('div', { class: 'ec-panel-head' },
                el('h2', { class: 'ec-panel-title' }, t('fs', i + 1), multi ? el('span', { class: 'ec-panel-bank' }, t('bank', state.bank + 1)) : null),
                el('div', { class: 'ec-field ec-name' }, el('label', {}, t('name')), nameInput)),
            el('div', { class: 'ec-tabs', role: 'tablist' },
                el('button', { class: 'ec-tab' + (isLong ? '' : ' is-sel'), role: 'tab', onclick: () => { state.sel.long = false; render(); } }, t('tab-short')),
                el('button', { class: 'ec-tab' + (isLong ? ' is-sel' : ''), role: 'tab', onclick: () => { state.sel.long = true; render(); } },
                    t('tab-long'), getAction(i + NUM_SW).msgs.length ? el('span', { class: 'ec-tab-dot' }) : null))
        );
        if (isLong) box.append(el('p', { class: 'ec-panel-help' }, t('long-help', secondsText(state.cfg.longMs))));

        if (multi) {
            box.append(checkField(t('same-all'), state.common[slot], v => {
                state.common[slot] = v;
                if (v) {   // copiar lo de este banco a todos
                    setAction(slot, a);
                    if (!isLong) state.cfg.banks.forEach((_, b) => { (state.labels[b] || (state.labels[b] = []))[i] = labels[i] || ''; });
                }
                changed();
            }, state.common[slot] ? t('same-all-help', state.cfg.banks.length) : null));
        }

        box.append(el('h3', { class: 'ec-h3' }, t('what')));

        // Primer selector: incluye "Nada"
        if (!a.msgs.length) {
            box.append(el('div', { class: 'ec-msg' }, selectField('', 'NONE',
                [{ value: 'NONE', label: t('type-none') }, ...KINDS.map(([v, k]) => ({ value: v, label: t(k) }))],
                v => { if (v !== 'NONE') { a.msgs = [newMessage(v)]; a.mode = 'TOGGLE'; commit(); } })));
        }

        a.msgs.forEach((m, mi) => box.append(messageCard(a, m, mi, commit, slot)));

        if (a.msgs.length && a.msgs.length < F.MAX_MSGS) {
            box.append(el('button', {
                class: 'ec-add', onclick: () => {
                    a.msgs.push(newMessage('CC'));
                    commit();
                }
            }, t('add-msg')), el('small', { class: 'ec-add-help' }, t('add-msg-help')));
        }

        if (F.hasCcOrNote(a)) {
            box.append(el('h3', { class: 'ec-h3' }, t('mode')));
            const modes = el('div', { class: 'ec-modes', role: 'radiogroup' });
            for (const md of ['TOGGLE', 'MOMENTARY', 'TRIGGER']) {
                modes.append(el('button', {
                    class: 'ec-mode' + (a.mode === md ? ' is-sel' : ''), role: 'radio', 'aria-checked': a.mode === md ? 'true' : 'false',
                    onclick: () => { a.mode = md; commit(); }
                }, el('strong', {}, t('mode-' + md.toLowerCase())), el('span', {}, t('mode-' + md.toLowerCase() + '-d'))));
            }
            box.append(modes);
        }

        // El resumen cuenta las dos funciones del switch.
        const short = isLong ? getAction(i) : a;
        const long = isLong ? a : getAction(i + NUM_SW);
        box.append(el('div', { class: 'ec-summary' }, el('span', {}, t('summary')),
            el('p', {}, describe(short, false)),
            long.msgs.length ? el('p', {}, describe(long, true)) : (isLong ? el('p', {}, t('sum-long-none')) : null)));
        return box;
    }

    function messageCard(a, m, mi, commit, slot) {
        const kind = msgKind(m);
        const otherStep = a.msgs.some((x, j) => j !== mi && F.isStep(x.type));
        const otherBank = a.msgs.some((x, j) => j !== mi && (x.type === BANK || x.type === BANK_STEP));
        const opts = [];
        if (mi === 0 && a.msgs.length === 1) opts.push({ value: 'NONE', label: t('type-none') });
        for (const [v, k] of KINDS) {
            const disabled = (otherStep && (v === 'PC_UP' || v === 'PC_DOWN')) ||
                (otherBank && (v === 'BANK' || v === 'BANK_UP' || v === 'BANK_DOWN'));
            opts.push({ value: v, label: t(k), disabled });
        }
        const card = el('div', { class: 'ec-msg' });
        const head = el('div', { class: 'ec-msg-head' },
            selectField(a.msgs.length > 1 ? t('msg-n', mi + 1) : '', kind, opts, v => {
                if (v === 'NONE') { a.msgs = []; }
                else {
                    a.msgs[mi] = newMessage(v, m);
                    if ((v === 'PC_UP' || v === 'PC_DOWN') && !F.isStep(m.type)) { a.rangeMin = 0; a.rangeMax = 127; a.wrap = true; }
                }
                commit();
            }));
        if (a.msgs.length > 1) {
            head.append(el('button', { class: 'ec-link ec-remove', onclick: () => { a.msgs.splice(mi, 1); commit(); } }, t('remove')));
        }
        card.append(head);

        const set = (fn) => (v) => { fn(v); commit(); };
        const chan = () => selectField(t('channel'), m.channel, channelOptions(), set(v => { m.channel = Number(v); }));

        switch (m.type) {
            case CC: {
                const free = freeCc(slot);
                const shared = sharedCc(slot, m.number);
                card.append(...[numField(t('cc-number'), m.number, 0, 127, set(v => { m.number = v; }), t('cc-help')),
                    shared.length ? el('p', { class: 'ec-warn' }, t('cc-shared', shared.join(', '), m.number)) : null,
                    shared.length && free !== null ? chips([{ value: free, label: t('cc-free', free) }], null, set(v => { m.number = v; })) : null,
                    el('details', { class: 'ec-adv', open: !!(m.channel || m.on !== 127 || m.off !== 0) },
                        el('summary', {}, t('advanced')),
                        el('div', { class: 'ec-grid2' },
                            numField(t('value-on'), m.on, 0, 127, set(v => { m.on = v; })),
                            a.mode === 'TRIGGER' ? null : numField(t('value-off'), m.off, 0, 127, set(v => { m.off = v; }))),
                        chan())].filter(Boolean));
                break;
            }
            case NOTE:
                card.append(numField(t('note-number'), m.number, 0, 127, set(v => { m.number = v; }), null,
                    el('span', { class: 'ec-unit' }, noteName(m.number))),
                    el('details', { class: 'ec-adv', open: !!(m.channel || m.on !== 127) },
                        el('summary', {}, t('advanced')),
                        numField(t('velocity'), m.on, 0, 127, set(v => { m.on = v; })),
                        chan()));
                break;
            case PC:
                card.append(numField(t('pc-number'), m.number, 0, 127, set(v => { m.number = v; }), t('pc-help')),
                    el('details', { class: 'ec-adv', open: !!m.channel }, el('summary', {}, t('advanced')), chan()));
                break;
            case PC_UP:
            case PC_DOWN:
                card.append(el('div', { class: 'ec-grid2' },
                    numField(t('range-min'), a.rangeMin, 0, 127, set(v => { a.rangeMin = v; if (a.rangeMax < v) a.rangeMax = v; })),
                    numField(t('range-max'), a.rangeMax, 0, 127, set(v => { a.rangeMax = v; if (a.rangeMin > v) a.rangeMin = v; }))),
                    checkField(t('wrap'), a.wrap, set(v => { a.wrap = v; })),
                    el('small', { class: 'ec-note' }, t('range-help')),
                    el('details', { class: 'ec-adv', open: !!m.channel }, el('summary', {}, t('advanced')), chan()));
                break;
            case BANK: {
                const n = state.cfg.banks.length;
                card.append(selectField(t('bank-target'), m.number,
                    Array.from({ length: F.MAX_BANKS }, (_, b) => ({ value: b, label: String(b + 1) })),
                    set(v => { m.number = Number(v); }), t('bank-help')));
                if (m.number >= n) card.append(el('p', { class: 'ec-warn' }, t('bank-missing', m.number + 1)));
                break;
            }
            case BANK_STEP:
                card.append(el('small', { class: 'ec-note' }, t('bankstep-help')));
                break;
            default: break;
        }
        return card;
    }


    // ---------------------------------------------------------------
    // Modo prueba (Web MIDI): ver en vivo lo que envía ESTRATO
    // ---------------------------------------------------------------
    const monitor = new window.EstratoMonitor.Monitor();
    let liveFrame = 0, flashTimer = 0;

    function renderModeBar() {
        $('ec-mode-edit').classList.toggle('is-sel', state.mode === 'edit');
        $('ec-mode-test').classList.toggle('is-sel', state.mode === 'test');
        $('ec-mode-edit').setAttribute('aria-selected', state.mode === 'edit' ? 'true' : 'false');
        $('ec-mode-test').setAttribute('aria-selected', state.mode === 'test' ? 'true' : 'false');
        document.body.classList.toggle('ec-testing', state.mode === 'test');
        const help = document.querySelector('.ec-board-help');
        help.setAttribute('data-ec', state.mode === 'test' ? 'board-help-test' : 'board-help');
        help.innerHTML = t(help.getAttribute('data-ec'));
    }

    function setMode(mode) {
        if (state.mode === mode) return;
        state.mode = mode;
        if (mode === 'test') {
            if (monitor.bank >= state.cfg.banks.length) monitor.bank = 0;
            monitor.bank = state.bank;
            if (state.midi.status === 'idle' && state.midi.access === null && 'requestMIDIAccess' in navigator) startMidi();
        } else {
            state.bank = Math.min(state.bank, state.cfg.banks.length - 1);
        }
        render();
    }

    async function startMidi() {
        const mi = state.midi;
        if (!('requestMIDIAccess' in navigator)) { mi.status = 'unsupported'; render(); return; }
        mi.status = 'asking';
        mi.error = null;
        render();
        try {
            mi.access = await navigator.requestMIDIAccess({ sysex: false });
        } catch (e) {
            mi.status = 'denied';
            render();
            return;
        }
        mi.access.onstatechange = () => { refreshInputs(false); };
        await refreshInputs(true);
    }

    async function refreshInputs(choose) {
        const mi = state.midi;
        if (!mi.access) return;
        mi.inputs = [...mi.access.inputs.values()].filter(i => i.state !== 'disconnected');
        refreshOutputs();
        const current = mi.input && mi.inputs.find(i => i.id === mi.input.id);
        if (!current) {
            if (mi.input) { mi.input.onmidimessage = null; mi.input = null; }
            const pick = mi.inputs.find(i => /estrato/i.test(i.name || '')) || (mi.inputs.length === 1 ? mi.inputs[0] : null);
            if (pick && (choose || /estrato/i.test(pick.name || ''))) { await useInput(pick); return; }
            mi.status = mi.inputs.length ? 'choose' : 'none';
        }
        if (state.mode === 'test') render();
    }

    // Salida hacia ESTRATO: la del mismo nombre que la entrada, o la que se llame ESTRATO.
    function refreshOutputs() {
        const mi = state.midi;
        mi.outputs = mi.access && mi.access.outputs ? [...mi.access.outputs.values()].filter(o => o.state !== 'disconnected') : [];
        if (mi.output && mi.outputs.some(o => o.id === mi.output.id)) return;
        const name = mi.input ? mi.input.name : '';
        mi.output = mi.outputs.find(o => name && o.name === name) || mi.outputs.find(o => /estrato/i.test(o.name || '')) ||
            (mi.outputs.length === 1 ? mi.outputs[0] : null);
    }

    async function sendToDevice() {
        const mi = state.midi, s = state.send;
        if (!mi.output) return;
        const ch = ((s.channel || state.cfg.channel) - 1) & 0x0F;
        const bytes = s.type === 'PC' ? [0xC0 | ch, s.number & 0x7F] : [0xB0 | ch, s.number & 0x7F, s.value & 0x7F];
        try {
            if (mi.output.open) await mi.output.open();
            mi.output.send(bytes);
            mi.sendError = null;
        } catch (e) {
            mi.sendError = t('s-error', mi.output.name, e && e.message ? e.message : String(e));
            render();
            return;
        }
        monitor.applySent(state.cfg, bytes, performance.now());
        scheduleLive();
    }

    function sendBox() {
        const mi = state.midi, s = state.send, cfg = state.cfg;
        const box = el('div', { class: 'ec-send' },
            el('h3', { class: 'ec-h3' }, t('s-title')),
            el('p', { class: 'ec-panel-help' }, t('s-help')));
        refreshOutputs();
        if (mi.outputs.length > 1 || !mi.output) {
            box.append(selectField(t('s-output'), mi.output ? mi.output.id : '',
                [{ value: '', label: '—' }, ...mi.outputs.map(o => ({ value: o.id, label: o.name }))],
                (id) => { mi.output = mi.outputs.find(o => o.id === id) || null; render(); }));
        }
        if (!mi.output) { box.append(el('p', { class: 'ec-note' }, t('s-no-output'))); return box; }

        // Copiar el primer CC o PC de un footswitch del banco en pantalla.
        const bank = cfg.banks[state.bank] || cfg.banks[0];
        const from = [{ value: '', label: '—' }];
        for (let i = 0; i < NUM_SW; i++) {
            const m = bank.sw[i].msgs.find(x => x.type === 'CC' || x.type === 'PC');
            if (m) from.push({ value: i, label: t('fs', i + 1) + ' · ' + m.type + ' ' + m.number });
        }
        if (from.length > 1) {
            box.append(selectField(t('s-from'), '', from, (v) => {
                if (v === '') return;
                const m = bank.sw[+v].msgs.find(x => x.type === 'CC' || x.type === 'PC');
                Object.assign(s, { type: m.type, channel: m.channel || 0, number: m.number });
                if (m.type === 'CC') s.value = m.on;
                render();
            }));
        }
        const row = el('div', { class: 'ec-send-row' });
        row.append(selectField(t('s-type'), s.type, [{ value: 'CC', label: 'CC' }, { value: 'PC', label: 'PC (Program Change)' }],
            (v) => { s.type = v; render(); }));
        row.append(numField(t('s-channel'), s.channel || cfg.channel, 1, 16, (v) => { s.channel = v; }));
        row.append(numField(t(s.type === 'PC' ? 's-number-pc' : 's-number-cc'), s.number, 0, 127, (v) => { s.number = v; }));
        if (s.type === 'CC') row.append(numField(t('s-value'), s.value, 0, 127, (v) => { s.value = v; }));
        box.append(row);
        box.append(el('button', {
            class: 'btn btn-primary ec-send-btn',
            onclick: (ev) => {
                // Un número escrito sin salir del campo todavía no disparó 'change'.
                ev.currentTarget.closest('.ec-send').querySelectorAll('input').forEach(i => i.dispatchEvent(new Event('change')));
                sendToDevice();
            }
        }, t('s-send')));
        if (mi.sendError) box.append(el('p', { class: 'ec-note ec-send-error' }, mi.sendError));
        return box;
    }

    async function useInput(input) {
        const mi = state.midi;
        if (mi.input) mi.input.onmidimessage = null;
        mi.input = null;
        try {
            await input.open();
        } catch (e) {
            mi.status = 'busy';
            mi.error = input.name;
            render();
            return;
        }
        mi.input = input;
        mi.status = 'listening';
        mi.output = null;
        refreshOutputs();
        input.onmidimessage = (ev) => onMidi(ev.data);
        render();
    }

    function onMidi(data) {
        if (state.mode !== 'test') return;
        monitor.handle(state.cfg, data, performance.now());
        if (monitor.bank !== state.bank) state.bank = monitor.bank;
        scheduleLive();
    }

    // Muchos mensajes por segundo (pedales): se redibuja una vez por cuadro.
    function scheduleLive() {
        if (liveFrame) return;
        liveFrame = requestAnimationFrame(() => {
            liveFrame = 0;
            renderBanks();
            renderBoard();
            renderLive();
            clearTimeout(flashTimer);
            const until = Math.max(...monitor.flash) - performance.now();
            if (until > 0) flashTimer = setTimeout(scheduleLive, until + 20);
        });
    }

    function msgText(m) {
        const ch = t('t-ch', m.channel);
        switch (m.type) {
            case 'CC': return `CC ${m.number} = ${m.value} · ${ch}`;
            case 'PC': return `PC ${m.number} · ${ch}`;
            case 'NOTE_ON': return `${t('t-note', noteName(m.number))} · ${t('t-vel', m.value)} · ${ch}`;
            default: return `${t('t-note-off', noteName(m.number))} · ${ch}`;
        }
    }

    function swName(i, bank) {
        const label = (state.labels[bank] || [])[i];
        return t('fs', i + 1) + (label ? ' (' + label + ')' : '');
    }

    function roleText(h, msg) {
        if (h.role === 'step') return t('t-role-step');
        if (msg.type === 'PC') return t('t-role-pc');
        if (msg.type.startsWith('NOTE')) return t(h.role === 'on' ? 't-role-note-on' : 't-role-note-off');
        return t(h.role === 'on' ? 't-role-on' : 't-role-off');
    }

    function testSwitch(i, a, long, label) {
        const now = performance.now();
        const lit = !!monitor.ledsOf(state.bank)[i];
        const flashing = monitor.isFlashing(i, now);
        const last = monitor.lastOf(state.bank, i);
        const done = monitor.responded.has(i);
        return el('div', {
            class: 'ec-fs ec-fs-test' + (flashing ? ' is-hit' : '') + (done ? ' is-done' : '') + (a.msgs.length || long.msgs.length ? '' : ' is-empty'),
            'data-fs': i + 1
        },
            el('span', { class: 'ec-led' + ((lit !== flashing) ? ' on' : '') }),
            el('span', { class: 'ec-fs-num' }, t('fs', i + 1)),
            el('span', { class: 'ec-fs-name' }, label || shortText(a)),
            el('span', { class: 'ec-fs-sub ec-fs-last' }, last ? msgText(last).split(' · ').slice(0, 1).join('') : (done ? '' : '—')),
            el('span', { class: 'ec-fs-cap' }));
    }

    function testExp(i, e) {
        const v = monitor.exp[i].value;
        return el('div', { class: 'ec-exp ec-exp-test' + (e.enabled ? '' : ' is-off'), 'data-exp': i + 1 },
            el('span', { class: 'ec-jack' }), el('span', { class: 'ec-exp-name' }, t('exp', i + 1)),
            el('span', { class: 'ec-exp-sub' }, e.enabled ? (v === null ? 'CC ' + e.cc : String(v)) : t('exp-off')));
    }

    function testPanel() {
        const mi = state.midi;
        const box = el('div', { class: 'ec-test' },
            el('h2', { class: 'ec-panel-title' }, t('t-title')),
            el('p', { class: 'ec-panel-help' }, t('t-help')));
        if (!state.link && 'serial' in navigator) box.append(el('p', { class: 'ec-note ec-test-tip' }, t('t-help-noserial')));

        const dev = el('div', { class: 'ec-test-dev' });
        const statusText = {
            idle: '', asking: t('t-asking'), unsupported: t('t-unsupported'), denied: t('t-denied'),
            none: t('t-no-input'), choose: t('t-choose'), busy: t('t-busy', mi.error),
            listening: t('t-listening', mi.input ? mi.input.name : '')
        }[mi.status] || '';
        dev.append(el('div', { class: 'ec-test-status ' + mi.status },
            el('span', { class: 'ec-dot' + (mi.status === 'listening' ? ' on' : '') }), el('span', {}, statusText)));
        if (mi.inputs.length > 1 || (mi.inputs.length && mi.status !== 'listening')) {
            dev.append(selectField(t('t-device'), mi.input ? mi.input.id : '',
                [{ value: '', label: '—' }, ...mi.inputs.map(i => ({ value: i.id, label: i.name }))],
                (id) => { const inp = mi.inputs.find(i => i.id === id); if (inp) useInput(inp); }));
        }
        if (['idle', 'denied', 'none', 'busy'].includes(mi.status) && 'requestMIDIAccess' in navigator) {
            dev.append(el('button', {
                class: 'btn btn-secondary ec-test-start',
                onclick: () => { if (mi.access) { refreshInputs(true); if (mi.status === 'busy' && mi.inputs.length) useInput(mi.inputs.find(i => i.name === mi.error) || mi.inputs[0]); } else startMidi(); }
            }, mi.access ? t('retry') : t('t-start')));
        }
        box.append(dev);
        if (mi.access) box.append(sendBox());
        box.append(el('div', { id: 'ec-test-live' }));
        return box;   // el contenido en vivo lo completa renderLive (ver renderPanel)
    }

    function renderLive() {
        const live = $('ec-test-live');
        if (!live || state.mode !== 'test') return;
        live.innerHTML = '';
        const cfg = state.cfg;

        // Footswitches
        const usable = [];
        for (let i = 0; i < NUM_SW; i++) {
            if (cfg.banks.some(b => b.sw[i].msgs.some(m => m.type !== 'BANK' && m.type !== 'BANK_STEP') ||
                b.long[i].msgs.some(m => m.type !== 'BANK' && m.type !== 'BANK_STEP'))) usable.push(i);
        }
        const done = usable.filter(i => monitor.responded.has(i)).length;
        const chips = el('div', { class: 'ec-chips' });
        for (let i = 0; i < NUM_SW; i++) {
            const ok = monitor.responded.has(i), na = !usable.includes(i);
            chips.append(el('span', { class: 'ec-chip' + (ok ? ' ok' : '') + (na ? ' na' : '') }, (ok ? '✓ ' : '') + t('fs', i + 1)));
        }
        live.append(el('h3', { class: 'ec-h3' }, t('t-switches') + ` · ${done}/${usable.length}`), chips);
        const na = [];
        for (let i = 0; i < NUM_SW; i++) if (!usable.includes(i)) na.push(t('fs', i + 1));
        if (na.length) live.append(el('small', { class: 'ec-note' }, t('t-unassigned', na.join(', '))));

        // Pedales
        live.append(el('h3', { class: 'ec-h3' }, t('t-pedals')));
        cfg.exp.forEach((e, i) => {
            const st = monitor.exp[i];
            const row = el('div', { class: 'ec-meter' + (e.enabled ? '' : ' is-off') });
            row.append(el('div', { class: 'ec-meter-head' }, el('strong', {}, t('exp', i + 1)),
                el('span', {}, e.enabled ? ('CC ' + e.cc + (st.value === null ? '' : ' = ' + st.value)) : t('t-exp-off'))));
            if (e.enabled) {
                const bar = el('div', { class: 'ec-meter-bar' });
                if (st.min !== null) {
                    bar.append(el('span', { class: 'ec-meter-range', style: `left:${st.min / 1.27}%;width:${(st.max - st.min) / 1.27}%` }));
                    bar.append(el('span', { class: 'ec-meter-val', style: `width:${st.value / 1.27}%` }));
                }
                row.append(bar);
                const r = monitor.expRange(cfg, i);
                row.append(el('div', { class: 'ec-meter-foot' },
                    st.min === null ? el('span', {}, t('t-exp-wait')) : null,
                    st.min !== null ? el('span', { class: r.reachedMin ? 'ok' : '' }, (r.reachedMin ? '✓ ' : '') + t('t-min') + ' ' + r.lo) : null,
                    st.min !== null ? el('span', { class: r.reachedMax ? 'ok' : '' }, (r.reachedMax ? '✓ ' : '') + t('t-max') + ' ' + r.hi) : null));
            }
            live.append(row);
        });

        // Registro
        live.append(el('div', { class: 'ec-log-head' },
            el('h3', { class: 'ec-h3' }, t('t-log') + (monitor.count ? ' · ' + t('t-total', monitor.count) : '')),
            el('button', { class: 'ec-link', onclick: () => { monitor.reset(state.bank); scheduleLive(); } }, t('t-reset'))));
        const log = el('ol', { class: 'ec-log' });
        if (!monitor.log.length) log.append(el('li', { class: 'ec-log-empty' }, t('t-log-empty')));
        for (const en of monitor.log.slice(0, 40)) {
            let who;
            if (en.sent) {
                who = t('t-sent') + ' · ' + (en.hits.length
                    ? en.hits.map(h => swName(h.index, en.bank)).join(t('t-or')) + ' · ' + roleText(en.hits[0], en.msg)
                    : t('t-sent-none'));
            } else if (en.exp.length) who = en.exp.map(i => t('exp', i + 1)).join(t('t-or'));
            else if (en.hits.length) {
                who = en.hits.map(h => swName(h.index, en.bank) + (h.long ? ' ' + t('t-long') : '')).join(t('t-or')) +
                    ' · ' + roleText(en.hits[0], en.msg);
            } else who = null;
            const time = new Date(Date.now() - (performance.now() - en.time)).toLocaleTimeString([], { hour12: false });
            log.append(el('li', { class: en.sent ? 'sent' : (who ? '' : 'nomatch') },
                el('time', {}, time),
                el('span', { class: 'ec-log-who' }, who || t('t-nomatch'),
                    en.bankGuessed ? el('em', {}, ' ' + t('t-bank-guess', en.bank + 1)) : null),
                el('span', { class: 'ec-log-msg' }, msgText(en.msg) + (en.repeat > 1 ? ` ×${en.repeat}` : ''))));
        }
        live.append(log);
    }

    // ---------------------------------------------------------------
    // Diálogo
    // ---------------------------------------------------------------
    function modal(title, body, opts) {
        opts = opts || {};
        $('ec-modal').hidden = false;
        $('ec-modal-title').textContent = title;
        $('ec-modal-body').innerHTML = body || '';
        const list = $('ec-modal-list');
        list.innerHTML = '';
        (opts.items || []).forEach(it => list.append(el('li', {}, it)));
        $('ec-progress').hidden = opts.progress === undefined;
        if (opts.progress !== undefined) progress(opts.progress);
        const actions = $('ec-modal-actions');
        actions.innerHTML = '';
        (opts.buttons || []).forEach(b => actions.append(el('button', {
            class: 'btn ' + (b.primary ? 'btn-primary' : 'btn-secondary'),
            onclick: () => { closeModal(); if (b.onclick) b.onclick(); }
        }, b.label)));
        const first = actions.querySelector('button');
        if (first) first.focus();
    }
    function progress(f) { $('ec-progress').firstElementChild.style.width = Math.round(f * 100) + '%'; }
    function closeModal() { $('ec-modal').hidden = true; }
    const closeBtn = () => [{ label: t('close'), primary: true }];

    // ---------------------------------------------------------------
    // Puerto serie
    // ---------------------------------------------------------------
    function isFinal(line) {
        return line.startsWith('OK') || (line.startsWith('ERR') && !line.startsWith('ERR line'));
    }

    class SerialLink {
        constructor(port) {
            this.port = port;
            this.lines = [];
            this.waiter = null;
            this.closed = false;
            this.buf = '';
        }

        async open() {
            await this.port.open({ baudRate: 115200 });   // CDC: no importa, pero nunca 1200 (resetea la placa)
            try { await this.port.setSignals({ dataTerminalReady: true, requestToSend: true }); } catch (e) { /* opcional */ }
            this.writer = this.port.writable.getWriter();
            this.reading = this.readLoop();
            // Si quedó un envío a medias de otra sesión, se descarta.
            await this.write('\nABORT\n');
            await sleep(300);
            this.lines = [];
        }

        async readLoop() {
            const decoder = new TextDecoder();
            while (!this.closed && this.port.readable) {
                this.reader = this.port.readable.getReader();
                try {
                    for (;;) {
                        const { value, done } = await this.reader.read();
                        if (done) break;
                        this.buf += decoder.decode(value, { stream: true });
                        let k;
                        while ((k = this.buf.indexOf('\n')) >= 0) {
                            this.lines.push(this.buf.slice(0, k).replace(/\r$/, ''));
                            this.buf = this.buf.slice(k + 1);
                        }
                        if (this.waiter && this.lines.length) { const w = this.waiter; this.waiter = null; w(); }
                    }
                } catch (e) {
                    break;
                } finally {
                    try { this.reader.releaseLock(); } catch (e) { /* ya liberado */ }
                }
            }
            this.closed = true;
            if (this.waiter) { const w = this.waiter; this.waiter = null; w(); }
        }

        async write(text) {
            if (this.closed) throw new LinkError('lost');
            await this.writer.write(new TextEncoder().encode(text));
        }

        async readLine(timeout) {
            const end = Date.now() + timeout;
            while (!this.lines.length) {
                if (this.closed) throw new LinkError('lost');
                const left = end - Date.now();
                if (left <= 0) throw new LinkError('timeout');
                await new Promise(res => {
                    const timer = setTimeout(() => { this.waiter = null; res(); }, left);
                    this.waiter = () => { clearTimeout(timer); res(); };
                });
            }
            return this.lines.shift();
        }

        // Orden y sus líneas hasta la respuesta final (OK / ERR)
        async command(text, timeout) {
            await this.write(text + '\n');
            const out = [];
            for (;;) {
                const line = await this.readLine(timeout || REPLY_TIMEOUT);
                out.push(line);
                if (isFinal(line)) return out;
            }
        }

        // START, las líneas, END. Devuelve las respuestas desde START.
        async sendBlock(start, lines, timeout, onProgress) {
            const reply = await this.command(start);
            if (!reply[reply.length - 1].startsWith('OK')) return reply;
            for (let i = 0; i < lines.length; i++) {
                await this.write(lines[i] + '\n');
                if (onProgress) onProgress((i + 1) / (lines.length + 1));
                if (i % 8 === 7) await sleep(2);   // el firmware lee mientras atiende los pedales
            }
            return reply.concat(await this.command('END', timeout));
        }

        async close() {
            this.closed = true;
            try { if (this.reader) await this.reader.cancel(); } catch (e) { /* nada */ }
            try { await this.reading; } catch (e) { /* nada */ }
            try { this.writer.releaseLock(); } catch (e) { /* nada */ }
            try { await this.port.close(); } catch (e) { /* nada */ }
        }
    }

    class LinkError extends Error {
        constructor(kind) { super(kind); this.kind = kind; }
    }

    function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

    function versionAtLeast(v, min) {
        const p = v.split('.').map(n => parseInt(n, 10) || 0);
        for (let i = 0; i < 3; i++) {
            if ((p[i] || 0) !== min[i]) return (p[i] || 0) > min[i];
        }
        return true;
    }

    async function connect(allPorts) {
        let port;
        try {
            port = await navigator.serial.requestPort(allPorts ? {} : { filters: KNOWN_VIDS.map(v => ({ usbVendorId: v })) });
        } catch (e) {
            return;   // el usuario cerró el selector
        }
        await openPort(port);
    }

    async function openPort(port) {
        const link = new SerialLink(port);
        $('ec-status-title').textContent = t('st-connecting');
        try {
            await link.open();
        } catch (e) {
            const busy = e && (e.name === 'InvalidStateError' || e.name === 'NetworkError');
            modal(t('m-connect-fail'), busy ? t('m-connect-busy') : t('m-connect-other', e && e.message), { buttons: closeBtn() });
            renderStatus();
            return;
        }
        let version;
        try {
            const reply = await link.command('VERSION');
            const m = /amatista-midi\s+(\d+\.\d+\.\d+)/.exec(reply[reply.length - 1]);
            if (!m) throw new LinkError('notestrato');
            version = m[1];
        } catch (e) {
            await link.close();
            if (e.kind === 'notestrato') modal(t('m-not-estrato'), t('m-not-estrato-body'), { buttons: closeBtn() });
            else modal(t('m-connect-fail'), t('m-connect-noanswer'), { buttons: closeBtn() });
            renderStatus();
            return;
        }
        if (!versionAtLeast(version, MIN_FW)) {
            await link.close();
            modal(t('m-old-fw'), t('m-old-fw-body', version), { buttons: closeBtn() });
            renderStatus();
            return;
        }
        state.link = link;
        state.fw = version;
        await readDevice(true);
    }

    function lostConnection() {
        if (!state.link) return;
        const link = state.link;
        state.link = null;
        state.fw = null;
        link.close();
        modal(t('m-lost'), t('m-lost-body'), { buttons: closeBtn() });
        render();
    }

    async function disconnect() {
        const link = state.link;
        state.link = null;
        state.fw = null;
        state.deviceText = null;
        if (link) await link.close();
        render();
    }

    function handleLinkError(e) {
        if (e && e.kind === 'lost') { lostConnection(); return; }
        modal(t('m-save-fail'), e && e.kind === 'timeout' ? t('m-timeout') : t('m-connect-other', e && e.message), { buttons: closeBtn() });
        if (e && e.kind === 'timeout') disconnect();
    }

    // Lee SHOW. Al conectar, si hay un borrador distinto se reemplaza igual:
    // lo que se ve es lo del controlador (el borrador queda en el archivo si se descargó).
    async function readDevice(onConnect) {
        if (!state.link) return;
        if (!onConnect && isDirty() && !confirm(t('m-read-unsaved'))) return;
        modal(t('m-reading'), '', {});
        let reply;
        try {
            reply = await state.link.command('SHOW');
        } catch (e) {
            closeModal();
            handleLinkError(e);
            return;
        }
        closeModal();
        const p = F.parseShow(reply);
        if (p.errors.length || !reply[reply.length - 1].startsWith('OK')) {
            modal(t('m-not-estrato'), t('m-not-estrato-body'), { buttons: closeBtn() });
            return;
        }
        loadConfig(p.config, null, { keepCommon: onConnect ? null : state.common.slice() });
        state.bank = p.config.activeBank;
        state.deviceText = configKey();
        changed();
    }

    // Reemplaza la configuración en pantalla. Los nombres se conservan por posición
    // (el controlador no los guarda), salvo que vengan del archivo.
    function loadConfig(cfg, labels, opts) {
        state.cfg = cfg;
        const n = cfg.banks.length;
        if (labels) state.labels = labels.map(l => (l || []).map(x => String(x || '').slice(0, 24)));
        state.labels = Array.from({ length: n }, (_, b) => (state.labels[b] || []).slice());
        // "Igual en todos los bancos": se conserva lo elegido si sigue siendo cierto
        // (p. ej. al volver a leer lo que se acaba de guardar); si no, se marcan los
        // slots que son iguales en todos los bancos.
        const equal = (s) => n > 1 && cfg.banks.every(b => F.sameAction(F.slotOf(b, s), F.slotOf(cfg.banks[0], s)));
        const keep = opts && opts.keepCommon && state.common.every((c, s) => !c || equal(s));
        state.common = [];
        for (let s = 0; s < 2 * NUM_SW; s++) state.common.push(keep ? !!opts.keepCommon[s] : equal(s));
        if (state.bank >= n) state.bank = 0;
        if (state.sel.kind === 'sw' && state.sel.index >= NUM_SW) state.sel = { kind: 'sw', index: 0, long: false };
    }

    // Línea del archivo enviado -> dónde está en la pantalla
    function whereIs(lines, lineNo) {
        let section = -1;
        for (let i = 0; i < lineNo && i < lines.length; i++) {
            const m = /^BANK\s+(\d)/.exec(lines[i]);
            if (m) section = Number(m[1]) - 1;
        }
        const line = lines[lineNo - 1] || '';
        const fs = /^FS(\d)(\s+LONG)?/.exec(line);
        if (fs) {
            const b = section < 0 ? state.bank : section;
            return { text: t(fs[2] ? 'where-long' : 'where-sw', b + 1, fs[1]), sel: { kind: 'sw', index: Number(fs[1]) - 1, long: !!fs[2] }, bank: b };
        }
        const ex = /^EXP(\d)/.exec(line);
        if (ex) return { text: t('exp-title', ex[1]), sel: { kind: 'exp', index: Number(ex[1]) - 1 } };
        if (/^(CHANNEL|PCRESET|LONGTIME)/.test(line)) return { text: t('where-global'), sel: { kind: 'global' } };
        return { text: t('where-line', lineNo) };
    }

    function replyItems(reply, lines) {
        const items = [];
        let first = null;
        for (const r of reply) {
            const m = /^(ERR|WARN) line (\d+): (.*)$/.exec(r);
            if (!m) continue;
            const w = whereIs(lines, Number(m[2]));
            if (!first && m[1] === 'ERR') first = w;
            const code = Object.keys(F.FIRMWARE_TEXT).find(k => m[3].startsWith(F.FIRMWARE_TEXT[k]));
            items.push(t('m-err-line', w.text, code ? t('e-' + code) : m[3]));
        }
        return { items, first };
    }

    function goTo(w) {
        if (!w || !w.sel) return;
        if (w.bank !== undefined) state.bank = w.bank;
        state.sel = w.sel;
        render();
    }

    async function save() {
        if (!state.link) return;
        const lines = deviceLines();

        // Antes de enviar: el archivo tiene que dar exactamente lo que se ve.
        const local = F.parseFile(lines.join('\n'));
        if (local.errors.length || F.formatShow(local.config).join('\n') !== configKey()) {
            const { items, first } = replyItems(local.errors.map(e => `ERR line ${e.line}: ${e.firmware}`), lines);
            modal(t('m-local-errors'), '', { items, buttons: closeBtn() });
            goTo(first);
            return;
        }

        try {
            modal(t('m-checking'), t('m-checking-body'), { progress: 0 });
            const check = await state.link.sendBlock('CHECK', lines, REPLY_TIMEOUT, f => progress(f * 0.3));
            if (!check[check.length - 1].startsWith('OK checked')) {
                const { items, first } = replyItems(check, lines);
                modal(t('m-check-errors'), t('m-check-errors-body'), { items, buttons: closeBtn() });
                goTo(first);
                return;
            }
            const warnings = replyItems(check, lines).items;

            modal(t('m-saving'), t('m-saving-body'), { progress: 0.3 });
            const saved = await state.link.sendBlock('BEGIN', lines, SAVE_TIMEOUT, f => progress(0.3 + f * 0.6));
            const last = saved[saved.length - 1];
            if (!last.startsWith('OK saved')) {
                const msg = last.includes('differ') ? t('m-save-factory')
                    : last.includes('interrupted') ? t('m-save-partial')
                        : last.includes('EEPROM') ? t('m-save-eeprom') : last;
                modal(t('m-save-fail'), msg, { buttons: closeBtn() });
                state.deviceText = null;   // no se sabe qué quedó: hay que leer
                render();
                return;
            }
            progress(0.95);

            // Verificación: leer lo que quedó
            const show = await state.link.command('SHOW');
            const back = F.parseShow(show);
            const ok = !back.errors.length && F.formatShow(back.config).join('\n') === configKey();
            state.deviceText = ok ? configKey() : F.formatShow(back.config).join('\n');
            state.cfg.activeBank = back.config.activeBank;
            progress(1);
            modal(ok ? t('m-saved') : t('m-save-fail'), ok ? t('m-saved-body') : t('m-verify-fail'), {
                items: warnings.length ? [t('m-saved-warn'), ...warnings] : [],
                buttons: [{ label: t('ok'), primary: true }]
            });
            render();
        } catch (e) {
            closeModal();
            handleLinkError(e);
        }
    }

    // ---------------------------------------------------------------
    // Archivo
    // ---------------------------------------------------------------
    function download() {
        const blob = new Blob([fileLines().join('\n') + '\n'], { type: 'text/plain;charset=utf-8' });
        const a = el('a', { href: URL.createObjectURL(blob), download: 'config.txt' });
        document.body.append(a);
        a.click();
        setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    }

    async function openFile(file) {
        if (!file) return;
        const text = await file.text();
        const lines = F.splitLines(text);
        const p = F.parseFile(text);
        if (p.errors.length) {
            const items = p.errors.slice(0, 12).map(e => t('m-err-line', t('where-line', e.line) + ' «' + lines[e.line - 1].trim().slice(0, 60) + '»', t('e-' + e.result)));
            modal(t('open-errors-title'), t('open-errors-body'), { items, buttons: closeBtn() });
            return;
        }
        p.config.activeBank = 0;
        loadConfig(p.config, p.labels);
        state.bank = 0;
        changed();
        modal(t('ok'), t('open-ok', file.name), { buttons: closeBtn() });
    }

    function factory() {
        if (!confirm(t('confirm-factory'))) return;
        loadConfig(F.factoryConfig(), [[]]);
        state.bank = 0;
        changed();
    }

    // ---------------------------------------------------------------
    // Inicio
    // ---------------------------------------------------------------
    function init() {
        try { lang = localStorage.getItem('amatista_lang') || 'es'; } catch (e) { /* nada */ }
        if (!T[lang]) lang = 'es';
        restore();
        if (!('serial' in navigator)) $('ec-compat').open = true;

        $('ec-connect').addEventListener('click', () => connect(false));
        $('ec-allports').addEventListener('click', () => connect(true));
        $('ec-read').addEventListener('click', () => readDevice(false));
        $('ec-save').addEventListener('click', save);
        $('ec-disconnect').addEventListener('click', disconnect);
        $('ec-download').addEventListener('click', download);
        $('ec-factory').addEventListener('click', factory);
        $('ec-open').addEventListener('change', (e) => { openFile(e.target.files[0]); e.target.value = ''; });
        $('ec-mode-edit').addEventListener('click', () => setMode('edit'));
        $('ec-mode-test').addEventListener('click', () => setMode('test'));
        $('ec-global-btn').addEventListener('click', selectGlobal);
        $('ec-savebar-btn').addEventListener('click', save);
        $('ec-modal').addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && $('ec-modal-actions').children.length) closeModal();
        });

        // Idioma: script.js cambia los textos del sitio; aquí, los del configurador.
        document.querySelectorAll('.lang-btn').forEach(b => b.addEventListener('click', () => {
            lang = T[b.dataset.lang] ? b.dataset.lang : 'es';
            render();
        }));

        if ('serial' in navigator) {
            navigator.serial.addEventListener('disconnect', (e) => {
                if (state.link && e.target === state.link.port) lostConnection();
            });
        }
        window.addEventListener('beforeunload', (e) => {
            if (state.link && isDirty()) { e.preventDefault(); e.returnValue = t('m-unsaved-leave'); }
        });

        render();
    }

    // Para pruebas automáticas
    window.EstratoConfig = { state, render, openPort, monitor };

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
