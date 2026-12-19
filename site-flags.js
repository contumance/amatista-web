/**
 * Banderas del sitio (feature flags).
 *
 * ESTRATO_PUBLIC
 *   true  → la sección ESTRATO se ve en todos lados.
 *   false → se oculta en el dominio de producción (amatista-efectos.online):
 *           el menú, la sección de la portada, el link del pie, el capítulo 5
 *           del manual, y las páginas estrato.html / estrato-config.html
 *           redirigen a la portada.
 *           En las vistas previas (Vercel) y en local se sigue viendo.
 *
 * Para revisarla en producción con la bandera en false:
 *   https://amatista-efectos.online/?estrato=1   (queda recordado en ese navegador)
 *   https://amatista-efectos.online/?estrato=0   (vuelve a ocultarla)
 *
 * Marcado: todo elemento con data-feature="estrato" se oculta cuando está apagada.
 * Una página entera se protege con <script src="site-flags.js" data-page="estrato">.
 *
 * Este archivo se carga en el <head>, antes del CSS, para que no haya parpadeo.
 */
(function () {
    var ESTRATO_PUBLIC = false;

    var PRODUCTION_HOSTS = ['amatista-efectos.online', 'www.amatista-efectos.online'];
    var PREVIEW_KEY = 'amatista_preview_estrato';

    var on = ESTRATO_PUBLIC;
    if (!on) {
        var isProduction = PRODUCTION_HOSTS.indexOf(location.hostname) !== -1;
        on = !isProduction;
        try {
            var q = new URLSearchParams(location.search).get('estrato');
            if (q === '1') localStorage.setItem(PREVIEW_KEY, '1');
            if (q === '0') localStorage.removeItem(PREVIEW_KEY);
            if (localStorage.getItem(PREVIEW_KEY) === '1') on = true;
        } catch (e) { /* localStorage bloqueado: se queda con lo calculado */ }
    }

    window.AMATISTA_FLAGS = { estrato: on };
    document.documentElement.setAttribute('data-estrato', on ? 'on' : 'off');

    if (on) return;

    var style = document.createElement('style');
    style.textContent = 'html[data-estrato="off"] [data-feature="estrato"]{display:none!important}';
    document.head.appendChild(style);

    var me = document.currentScript;
    if (me && me.getAttribute('data-page') === 'estrato') {
        document.documentElement.style.visibility = 'hidden';
        location.replace('index.html');
    }
})();
