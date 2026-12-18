document.addEventListener('DOMContentLoaded', () => {
    // 0. Quitar el foco antes de cerrar cualquier modal (evita el aviso aria-hidden en consola)
    document.addEventListener('hide.bs.modal', () => {
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    });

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

    /* =====================================================
       LOGIN DE ADMIN (Supabase Auth)
       - Máximo 3 intentos fallidos, luego bloqueo de 5 s
    ===================================================== */
    const accountBtn = document.getElementById('account-btn');
    const loginModalEl = document.getElementById('loginModal');

    if (accountBtn && loginModalEl) {
        const MAX_ATTEMPTS = 3;
        const LOCK_SECONDS = 5; // subir a 30–60 en producción
        const GUARD_KEY = 'alonails-login-guard';
        const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        const loginModal = new bootstrap.Modal(loginModalEl);
        const form = document.getElementById('login-form');
        const emailInput = document.getElementById('login-email');
        const passInput = document.getElementById('login-password');
        const submitBtn = document.getElementById('login-submit');
        const messageEl = document.getElementById('login-message');
        const togglePassBtn = document.getElementById('login-toggle-pass');

        let lockTimer = null;

        /* --- Estado de intentos (persiste si se recarga la página) --- */
        const readGuard = () => {
            try {
                return JSON.parse(localStorage.getItem(GUARD_KEY)) || { attempts: 0, lockUntil: 0 };
            } catch {
                return { attempts: 0, lockUntil: 0 };
            }
        };
        const writeGuard = (guard) => localStorage.setItem(GUARD_KEY, JSON.stringify(guard));

        /* --- Utilidades de interfaz --- */
        const showMessage = (text, type = 'info') => {
            messageEl.textContent = text;
            messageEl.className = `auth-message ${type}`;
            messageEl.hidden = !text;
        };

        const setFieldsDisabled = (disabled) => {
            emailInput.disabled = disabled;
            passInput.disabled = disabled;
            submitBtn.disabled = disabled;
        };

        const setBusy = (busy) => {
            setFieldsDisabled(busy);
            submitBtn.textContent = busy ? 'Entrando…' : 'Entrar';
        };

        /* --- Bloqueo temporal con cuenta regresiva --- */
        const startLockCountdown = () => {
            clearInterval(lockTimer);

            const tick = () => {
                const secondsLeft = Math.ceil((readGuard().lockUntil - Date.now()) / 1000);

                if (secondsLeft <= 0) {
                    clearInterval(lockTimer);
                    writeGuard({ attempts: 0, lockUntil: 0 });
                    setFieldsDisabled(false);
                    showMessage('Ya puedes intentarlo de nuevo.', 'info');
                    return;
                }

                setFieldsDisabled(true);
                showMessage(`Demasiados intentos fallidos. Espera ${secondsLeft} s para volver a intentar.`, 'error');
            };

            tick();
            lockTimer = setInterval(tick, 250);
        };

        const isLocked = () => readGuard().lockUntil > Date.now();

        /* --- Abrir modal: si ya hay sesión, ir directo al panel --- */
        accountBtn.addEventListener('click', async () => {
            try {
                const { data } = await db.auth.getSession();
                if (data && data.session) {
                    window.location.href = 'admin.html';
                    return;
                }
            } catch (err) {
                console.error('No se pudo comprobar la sesión:', err);
            }
            loginModal.show();
        });

        loginModalEl.addEventListener('show.bs.modal', () => {
            if (isLocked()) startLockCountdown();
        });

        loginModalEl.addEventListener('shown.bs.modal', () => {
            if (!emailInput.disabled) emailInput.focus();
        });

        loginModalEl.addEventListener('hidden.bs.modal', () => {
            clearInterval(lockTimer);
            form.reset();
            passInput.type = 'password';
            togglePassBtn.querySelector('i').className = 'ph ph-eye';
            togglePassBtn.setAttribute('aria-label', 'Mostrar contraseña');
            showMessage('');
            setBusy(false);
        });

        /* --- Mostrar / ocultar contraseña --- */
        togglePassBtn.addEventListener('click', () => {
            const showing = passInput.type === 'text';
            passInput.type = showing ? 'password' : 'text';
            togglePassBtn.querySelector('i').className = showing ? 'ph ph-eye' : 'ph ph-eye-slash';
            togglePassBtn.setAttribute('aria-label', showing ? 'Mostrar contraseña' : 'Ocultar contraseña');
        });

        /* --- Envío del formulario --- */
        form.addEventListener('submit', async (e) => {
            e.preventDefault();

            if (isLocked()) {
                startLockCountdown();
                return;
            }

            const email = emailInput.value.trim();
            const password = passInput.value;

            // Validaciones básicas (no cuentan como intento)
            if (!EMAIL_REGEX.test(email)) {
                showMessage('Escribe un correo electrónico válido.', 'error');
                emailInput.focus();
                return;
            }
            if (!password) {
                showMessage('Escribe tu contraseña.', 'error');
                passInput.focus();
                return;
            }

            showMessage('');
            setBusy(true);

            let result;
            try {
                result = await db.auth.signInWithPassword({ email, password });
            } catch (err) {
                console.error('Error de conexión con Supabase:', err);
                setBusy(false);
                showMessage('No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.', 'error');
                return;
            }

            const { error } = result;

            /* ✔ Inicio de sesión exitoso */
            if (!error) {
                writeGuard({ attempts: 0, lockUntil: 0 });
                emailInput.disabled = true;
                passInput.disabled = true;
                submitBtn.textContent = 'Acceso correcto';
                showMessage('Inicio de sesión exitoso. Redirigiendo al panel…', 'success');
                setTimeout(() => { window.location.href = 'admin.html'; }, 1000);
                return;
            }

            /* ✖ Error */
            setBusy(false);

            const wrongCredentials =
                error.code === 'invalid_credentials' || /invalid login credentials/i.test(error.message || '');

            if (wrongCredentials) {
                const guard = readGuard();
                guard.attempts += 1;

                if (guard.attempts >= MAX_ATTEMPTS) {
                    guard.lockUntil = Date.now() + LOCK_SECONDS * 1000;
                    writeGuard(guard);
                    passInput.value = '';
                    startLockCountdown();
                } else {
                    writeGuard(guard);
                    const left = MAX_ATTEMPTS - guard.attempts;
                    showMessage(
                        `Correo o contraseña incorrectos. Te ${left === 1 ? 'queda 1 intento' : `quedan ${left} intentos`}.`,
                        'error'
                    );
                    passInput.select();
                }
                return;
            }

            // Otros errores (no cuentan como intento fallido)
            if (error.code === 'email_not_confirmed') {
                showMessage('Tu correo aún no está confirmado. Revisa tu bandeja de entrada.', 'error');
            } else if (error.status === 429 || error.code === 'over_request_rate_limit') {
                showMessage('Demasiadas solicitudes. Espera un momento e inténtalo de nuevo.', 'error');
            } else {
                console.error('Error de autenticación:', error);
                showMessage('No se pudo iniciar sesión. Inténtalo de nuevo más tarde.', 'error');
            }
        });
    }
});