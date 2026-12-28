/**
 * Banderas del sitio (feature flags).
 *
 * Cada sección nueva puede salir oculta y publicarse cambiando una línea de FEATURES.
 *
 * ESTRATO
 *   true  → la sección ESTRATO se ve en todos lados.
 *   false → se oculta en el dominio de producción (amatista-efectos.online):
 *           el menú, la sección de la portada, el link del pie, el capítulo 5
 *           del manual, y las páginas estrato.html / estrato-config.html
 *           redirigen a la portada.
 *
 * GRAV (GRAV dumb&bass, colaboración con G F Fiebelkorn)
 *   true  → la tarjeta en Colaboraciones y plugin.html?id=grav se ven en todos lados.
 *   false → en producción se ocultan la tarjeta y la página plugin.html?id=grav
 *           (redirige a la portada).
 *
 * Con la bandera en false, en las vistas previas (Vercel) y en local se sigue viendo todo.
 * Para revisar una sección en producción:
 *   https://amatista-efectos.online/?estrato=1   (queda recordado en ese navegador)
 *   https://amatista-efectos.online/?estrato=0   (vuelve a ocultarla)
 *   https://amatista-efectos.online/?grav=1      (lo mismo para GRAV)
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

    var PRODUCTION_HOSTS = ['amatista-efectos.online', 'www.amatista-efectos.online'];
    var isProduction = PRODUCTION_HOSTS.indexOf(location.hostname) !== -1;

    var params;
    try { params = new URLSearchParams(location.search); } catch (e) { params = null; }

    var flags = {};
    var hiddenCss = [];
    Object.keys(FEATURES).forEach(function (name) {
        var on = FEATURES[name];
        if (!on) {
            on = !isProduction;
            var key = 'amatista_preview_' + name;
            try {
                var q = params ? params.get(name) : null;
                if (q === '1') localStorage.setItem(key, '1');
                if (q === '0') localStorage.removeItem(key);
                if (localStorage.getItem(key) === '1') on = true;
            } catch (e) { /* localStorage bloqueado: se queda con lo calculado */ }
        }
        flags[name] = on;
        document.documentElement.setAttribute('data-' + name, on ? 'on' : 'off');
        if (!on)
            hiddenCss.push('html[data-' + name + '="off"] [data-feature="' + name + '"]{display:none!important}');
    });

    window.AMATISTA_FLAGS = flags;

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
