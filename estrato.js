/**
 * ESTRATO — galería de producto.
 *
 * Para agregar fotos: copiar los archivos a assets/estrato/ y sumarlos a
 * ESTRATO_GALLERY (la primera es la portada). Con una sola foto no se muestran
 * miniaturas ni flechas; con dos o más aparecen solas.
 * Recomendado: JPG de ~1600 px de lado mayor y < 400 KB.
 */
const ESTRATO_GALLERY = [
    {
        src: 'assets/estrato/estrato01_01.jpg',
        alt: {
            es: 'ESTRATO #01 visto desde arriba: tapa de madera con veta de resina epoxi violeta, marco de madera y seis footswitches',
            en: 'ESTRATO #01 from above: wooden top with a purple epoxy resin vein, wooden frame and six footswitches'
        }
    },
    {
        src: 'assets/estrato/estrato01_02.jpg',
        alt: {
            es: 'ESTRATO #01 en perspectiva: costado de madera con las perforaciones para los conectores',
            en: 'ESTRATO #01 in perspective: wooden side with the connector cutouts'
        }
    },
    {
        src: 'assets/estrato/estrato01_03.jpg',
        alt: {
            es: 'Detalle de la veta de la madera y la resina violeta junto a un footswitch',
            en: 'Detail of the wood grain and purple resin next to a footswitch'
        }
    },
    {
        src: 'assets/estrato/estrato01_04.jpg',
        alt: {
            es: 'ESTRATO #01 completo, vista superior en formato vertical',
            en: 'ESTRATO #01, full top view in portrait format'
        }
    },
    {
        src: 'assets/estrato/estrato01_05.jpg',
        alt: {
            es: 'Detalle de la resina violeta y el logo incrustado',
            en: 'Detail of the purple resin and the inlaid logo'
        }
    },
];

// Capas de fondo animadas (SMIL): se pausan si el sistema pide reducir movimiento.
document.addEventListener('DOMContentLoaded', () => {
    const strata = document.querySelector('.estrato-strata');
    if (!strata || typeof strata.pauseAnimations !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply = () => (mq.matches ? strata.pauseAnimations() : strata.unpauseAnimations());
    apply();
    if (mq.addEventListener) mq.addEventListener('change', apply);
});

document.addEventListener('DOMContentLoaded', () => {
    const wrap = document.getElementById('eg-main-wrap');
    const img = document.getElementById('eg-main-img');
    const thumbs = document.getElementById('eg-thumbs');
    const prev = document.getElementById('eg-prev');
    const next = document.getElementById('eg-next');
    const counter = document.getElementById('eg-counter');
    if (!wrap || !img || ESTRATO_GALLERY.length === 0) return;

    const lang = () => (document.documentElement.lang === 'en' ? 'en' : 'es');
    const multi = ESTRATO_GALLERY.length > 1;
    let current = 0;
    let lightbox = null;

    function altFor(i) {
        const a = ESTRATO_GALLERY[i].alt || {};
        return a[lang()] || a.es || 'ESTRATO #01';
    }

    function show(i) {
        const n = ESTRATO_GALLERY.length;
        current = (i + n) % n;
        img.src = ESTRATO_GALLERY[current].src;
        img.alt = altFor(current);
        thumbs.querySelectorAll('.thumb').forEach((t, k) => {
            t.classList.toggle('active', k === current);
            t.setAttribute('aria-current', k === current ? 'true' : 'false');
        });
        if (counter) counter.textContent = `${current + 1} / ${n}`;
        if (lightbox && lightbox.classList.contains('active')) {
            const lbImg = lightbox.querySelector('img');
            lbImg.src = img.src;
            lbImg.alt = img.alt;
        }
    }

    if (multi) {
        ESTRATO_GALLERY.forEach((item, i) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'thumb';
            b.setAttribute('aria-label', `${i + 1} / ${ESTRATO_GALLERY.length}`);
            const t = document.createElement('img');
            t.src = item.src;
            t.alt = '';
            t.loading = 'lazy';
            b.appendChild(t);
            b.addEventListener('click', () => show(i));
            thumbs.appendChild(b);
        });
        [prev, next, counter].forEach(el => el && (el.hidden = false));
        prev.addEventListener('click', e => { e.stopPropagation(); show(current - 1); });
        next.addEventListener('click', e => { e.stopPropagation(); show(current + 1); });

        // Deslizar con el dedo en móvil
        let x0 = null;
        wrap.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
        wrap.addEventListener('touchend', e => {
            if (x0 === null) return;
            const dx = e.changedTouches[0].clientX - x0;
            x0 = null;
            if (Math.abs(dx) > 40) {
                wrap.dataset.swiped = '1';
                show(current + (dx < 0 ? 1 : -1));
            }
        });
    } else {
        thumbs.hidden = true;
    }

    function openLightbox() {
        if (!lightbox) {
            lightbox = document.createElement('div');
            lightbox.className = 'lightbox-overlay estrato-lightbox';
            lightbox.setAttribute('role', 'dialog');
            lightbox.setAttribute('aria-modal', 'true');
            lightbox.innerHTML = `
                <button class="lightbox-close" aria-label="Close">&times;</button>
                ${multi ? '<button class="estrato-nav-arrow prev" aria-label="Previous">&#8249;</button><button class="estrato-nav-arrow next" aria-label="Next">&#8250;</button>' : ''}
                <img src="" alt="">
            `;
            document.body.appendChild(lightbox);
            lightbox.addEventListener('click', e => {
                if (e.target.closest('.estrato-nav-arrow')) {
                    e.stopPropagation();
                    show(current + (e.target.closest('.next') ? 1 : -1));
                    return;
                }
                closeLightbox();
            });
        }
        const lbImg = lightbox.querySelector('img');
        lbImg.src = img.src;
        lbImg.alt = img.alt;
        lightbox.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    function closeLightbox() {
        if (!lightbox) return;
        lightbox.classList.remove('active');
        document.body.style.overflow = '';
    }

    wrap.addEventListener('click', () => {
        if (wrap.dataset.swiped) { delete wrap.dataset.swiped; return; }
        openLightbox();
    });
    wrap.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLightbox(); }
    });

    document.addEventListener('keydown', e => {
        const open = lightbox && lightbox.classList.contains('active');
        if (e.key === 'Escape' && open) closeLightbox();
        if (!multi) return;
        if (e.key === 'ArrowRight' && (open || wrap.contains(document.activeElement))) show(current + 1);
        if (e.key === 'ArrowLeft' && (open || wrap.contains(document.activeElement))) show(current - 1);
    });

    // Actualizar textos alternativos al cambiar de idioma
    document.querySelectorAll('.lang-btn').forEach(b => b.addEventListener('click', () => show(current)));

    show(0);
});
