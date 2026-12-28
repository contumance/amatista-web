/**
 * Banderas del sitio (feature flags): secciones que todavía no son públicas.
 *
 * Para publicar una sección: cambiar su línea de FEATURES a true. Nada más.
 *
 *   estrato → ESTRATO: menú, sección de la portada, link del pie, capítulo 5 del manual,
 *             estrato.html y estrato-config.html (redirigen a la portada).
 *   grav    → GRAV dumb&bass: tarjeta en Colaboraciones, plugin.html?id=grav (redirige a la
 *             portada) y su guía en docs.html.
 *
 * Con la bandera en false la sección está OCULTA EN TODOS LOS DOMINIOS (el propio, www, los alias
 * *.vercel.app de producción, GitHub Pages…). Solo se ve:
 *   - en local (localhost, 127.0.0.1, archivo abierto desde el disco);
 *   - en las vistas previas de ramas de Vercel (dominios con "-git-");
 *   - en un navegador que pidió la vista previa con ?<nombre>=1 (p. ej. ?estrato=1). Queda
 *     recordado en ese navegador hasta ?<nombre>=0, y mientras tanto se muestra un aviso abajo a
 *     la derecha ("Vista previa") con un botón para volver a ocultarla.
 *
 * Marcado: todo elemento con data-feature="<nombre>" se oculta cuando está apagada.
 * Una página entera se protege con <script src="site-flags.js" data-page="<nombre>">;
 * plugin.html?id=<nombre> se protege solo.
 *
 * Este archivo se carga en el <head>, antes del CSS, para que no haya parpadeo.
 */
(function () {
    var FEATURES = {
        estrato: false,
        grav: false
    };

    var LABELS = { estrato: 'ESTRATO', grav: 'GRAV' };

    var host = location.hostname;
    var isLocal = location.protocol === 'file:' || host === 'localhost' || host === '127.0.0.1' || host === '';
    var isBranchPreview = /-git-.*\.vercel\.app$/.test(host);
    var showUnpublished = isLocal || isBranchPreview;

    var params;
    try { params = new URLSearchParams(location.search); } catch (e) { params = null; }

    var flags = {};
    var previewed = [];   // secciones no públicas que este navegador pidió ver
    var hiddenCss = [];
    Object.keys(FEATURES).forEach(function (name) {
        var on = FEATURES[name];
        if (!on) {
            on = showUnpublished;
            var key = 'amatista_preview_' + name;
            try {
                var q = params ? params.get(name) : null;
                if (q === '1') localStorage.setItem(key, '1');
                if (q === '0') localStorage.removeItem(key);
                if (localStorage.getItem(key) === '1') {
                    on = true;
                    if (!showUnpublished) previewed.push(name);
                }
            } catch (e) { /* localStorage bloqueado: se queda con lo calculado */ }
        }
        flags[name] = on;
        document.documentElement.setAttribute('data-' + name, on ? 'on' : 'off');
        if (!on)
            hiddenCss.push('html[data-' + name + '="off"] [data-feature="' + name + '"]{display:none!important}');
    });

    window.AMATISTA_FLAGS = flags;

    // Aviso de vista previa: quien ve una sección no pública en el sitio real lo sabe siempre.
    if (previewed.length > 0) {
        var showBadge = function () {
            var names = previewed.map(function (n) { return LABELS[n] || n; }).join(' · ');
            var es = (document.documentElement.lang || 'es').indexOf('en') !== 0;
            var badge = document.createElement('div');
            badge.id = 'preview-badge';
            badge.setAttribute('style', 'position:fixed;right:14px;bottom:14px;z-index:99999;display:flex;gap:10px;align-items:center;' +
                'padding:8px 12px;border-radius:10px;background:#1b1426;border:1px solid #c084fc;color:#ece9f2;' +
                'font:600 12px/1.3 system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.5)');
            badge.innerHTML = '<span>' + (es ? 'Vista previa: ' : 'Preview: ') + names +
                (es ? ' (no público)' : ' (not public)') + '</span>';
            var off = document.createElement('a');
            off.textContent = es ? 'Ocultar' : 'Hide';
            off.setAttribute('style', 'color:#c084fc;text-decoration:underline;cursor:pointer');
            off.href = '#';
            off.onclick = function (ev) {
                ev.preventDefault();
                try { previewed.forEach(function (n) { localStorage.removeItem('amatista_preview_' + n); }); } catch (e) { }
                location.reload();
            };
            badge.appendChild(off);
            document.body.appendChild(badge);
        };
        if (document.body) showBadge();
        else document.addEventListener('DOMContentLoaded', showBadge);
    }

    if (hiddenCss.length === 0) return;

    var style = document.createElement('style');
    style.textContent = hiddenCss.join('\n');
    document.head.appendChild(style);

    // Páginas enteras ocultas: data-page="<nombre>" o plugin.html?id=<nombre>.
    var me = document.currentScript;
    var page = me ? me.getAttribute('data-page') : null;
    var isPluginPage = /plugin(\.html)?$/.test(location.pathname);
    var pluginId = isPluginPage && params ? params.get('id') : null;
    var blocked = (page && flags[page] === false) || (pluginId && flags[pluginId] === false);
    if (blocked) {
        document.documentElement.style.visibility = 'hidden';
        location.replace('index.html');
    }
})();
