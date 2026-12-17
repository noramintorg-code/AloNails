document.addEventListener('DOMContentLoaded', () => {
    // 1. Menú hamburguesa en móvil
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    const mainNav = document.getElementById('main-nav');

    if (mobileMenuBtn && mainNav) {
        mobileMenuBtn.addEventListener('click', () => {
            mainNav.classList.toggle('active');
        });
    }

    // 2. Cambio de moneda (base para el futuro catálogo)
    const currencySelect = document.getElementById('currency');
    if (currencySelect) {
        currencySelect.addEventListener('change', (e) => {
            console.log(`Moneda seleccionada: ${e.target.value}`);
        });
    }

    // 3. Botón de búsqueda (placeholder hasta agregar el buscador)
    const searchBtn = document.getElementById('search-btn');
    if (searchBtn) {
        searchBtn.addEventListener('click', () => {
            console.log('Abrir barra de búsqueda');
        });
    }

    // 4. Desplazamiento suave para enlaces internos
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
        anchor.addEventListener('click', (e) => {
            const targetId = anchor.getAttribute('href');
            if (targetId && targetId.length > 1) {
                const targetEl = document.querySelector(targetId);
                if (targetEl) {
                    e.preventDefault();
                    targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            }
        });
    });

    // 5. Carrusel de la galería de trabajos
    const galleryTrack = document.getElementById('gallery-track');
    const prevBtn = document.getElementById('gallery-prev');
    const nextBtn = document.getElementById('gallery-next');

    if (galleryTrack && prevBtn && nextBtn) {
        const getScrollStep = () => {
            const firstCard = galleryTrack.querySelector('.gallery-card');
            return firstCard ? firstCard.offsetWidth + 28 : 368;
        };

        const updateArrows = () => {
            const maxScroll = galleryTrack.scrollWidth - galleryTrack.clientWidth - 2;
            prevBtn.disabled = galleryTrack.scrollLeft <= 2;
            nextBtn.disabled = galleryTrack.scrollLeft >= maxScroll;
        };

        prevBtn.addEventListener('click', () => {
            galleryTrack.scrollBy({ left: -getScrollStep(), behavior: 'smooth' });
        });

        nextBtn.addEventListener('click', () => {
            galleryTrack.scrollBy({ left: getScrollStep(), behavior: 'smooth' });
        });

        galleryTrack.addEventListener('scroll', updateArrows);
        window.addEventListener('resize', updateArrows);
        updateArrows();
    }

        /* =====================================================
       MODO NOCHE (con persistencia en localStorage)
    ===================================================== */
    const themeToggle = document.getElementById('themeToggle');
    const htmlEl = document.documentElement;

    if (themeToggle) {
        const themeIcon = themeToggle.querySelector('i');

        const applyTheme = (theme) => {
            htmlEl.setAttribute('data-theme', theme);
            localStorage.setItem('alonails-theme', theme);
            if (themeIcon) {
                themeIcon.className = theme === 'dark' ? 'ph ph-sun' : 'ph ph-moon';
            }
            themeToggle.setAttribute('title', theme === 'dark' ? 'Modo Día' : 'Modo Noche');
        };

        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        const savedTheme = localStorage.getItem('alonails-theme') || (prefersDark ? 'dark' : 'light');
        applyTheme(savedTheme);

        themeToggle.addEventListener('click', () => {
            const current = htmlEl.getAttribute('data-theme');
            applyTheme(current === 'dark' ? 'light' : 'dark');
        });
    }
});