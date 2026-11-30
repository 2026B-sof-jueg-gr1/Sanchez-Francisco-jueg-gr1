/* ============================================================================
   DEATH SONG: El Último Eco — landing/scroll-fx.js
   Motor Interactivo Nativo de Scroll, Medios y Visor Modal:
     1. Botón "Volver al Umbral" y enlaces #inicio (subida limpia a top: 0)
     2. Gestor de imagen del Hero y placeholders multimedia sin íconos rotos
     3. Revelado continuo del fondo animado fijo al cubrirse el Hero
     4. Revelado progresivo de secciones con IntersectionObserver (Dune)
     5. Marcos circulares giratorios bidireccionales con inercia (Dune)
     6. Códice 3D fijo/anclado en pantalla al girar la rueda (Banishers)
     7. Visor Modal (Lightbox) accesible con flechas, teclado, swipe y cierre
   100% JavaScript nativo · Acelerado por GPU
   ============================================================================ */

(() => {
  'use strict';

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function lerp(start, end, factor) {
    return start + (end - start) * factor;
  }

  function easeInOutCubic(t) {
    return t < 0.5
      ? 4 * t * t * t
      : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  /* --------------------------------------------------------------------------
     1. BOTÓN "VOLVER AL UMBRAL" Y MARCA DEL NAVBAR
     Usa window.scrollTo con preventDefault() para subir hasta top: 0 sin fallos
     -------------------------------------------------------------------------- */
  function initScrollTopLinks() {
    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const topLinks = document.querySelectorAll('a[href="#inicio"], [data-scroll-top]');

    topLinks.forEach((link) => {
      link.addEventListener('click', (event) => {
        event.preventDefault();
        window.scrollTo({
          top: 0,
          left: 0,
          behavior: reducedMotionQuery.matches ? 'auto' : 'smooth'
        });

        try {
          if (window.history && typeof window.history.replaceState === 'function') {
            window.history.replaceState(null, '', '#inicio');
          }
        } catch (_error) {
          // Algunos navegadores restringen replaceState en file://
        }
      });
    });
  }

  /* --------------------------------------------------------------------------
     2. GESTOR DE IMAGEN DEL HERO Y PLACEHOLDERS MULTIMEDIA
     Muestra tarjetas guía elegantes si algún archivo en ./assets/media/ aún no
     existe, evitando íconos rotos y habilitando zoom solo en imágenes cargadas.
     -------------------------------------------------------------------------- */
  function initMediaHandlers() {
    // --- Imagen inicial del Hero (./assets/media/hero-bg.webp) ---
    const heroEl = document.querySelector('[data-hero-curtain]');
    const heroBgImg = document.querySelector('[data-hero-bg]');

    if (heroEl && heroBgImg) {
      const showHeroBg = () => {
        if (heroBgImg.naturalWidth > 0) {
          heroBgImg.style.display = '';
          heroEl.classList.add('has-hero-image');
        }
      };

      const hideHeroBg = () => {
        heroEl.classList.remove('has-hero-image');
        heroBgImg.style.display = 'none';
      };

      if (heroBgImg.complete) {
        if (heroBgImg.naturalWidth > 0) {
          showHeroBg();
        } else {
          hideHeroBg();
        }
      } else {
        heroBgImg.addEventListener('load', showHeroBg, { once: true });
        heroBgImg.addEventListener('error', hideHeroBg, { once: true });
      }
    }

    // --- Contenedores de Combate, Galería y Códice ---
    const containers = document.querySelectorAll('[data-media-container]');

    const videoVisibilityObserver =
      typeof window.IntersectionObserver === 'function'
        ? new IntersectionObserver(
            (entries) => {
              entries.forEach((entry) => {
                const video = entry.target;
                if (!video.dataset.ready) return;
                if (entry.isIntersecting) {
                  video.play().catch(() => {});
                } else {
                  video.pause();
                }
              });
            },
            { threshold: 0.15 }
          )
        : null;

    containers.forEach((container) => {
      const img = container.querySelector('[data-media-img]');
      const video = container.querySelector('[data-media-video]');

      if (img) {
        const markImgReady = () => {
          if (img.naturalWidth > 0) {
            img.style.display = '';
            container.classList.add('has-media');
            if (img.hasAttribute('data-lightbox-item')) {
              img.setAttribute('tabindex', '0');
              img.setAttribute('role', 'button');
              if (!img.getAttribute('aria-label')) {
                const caption = img.dataset.lightboxCaption || img.alt || 'Ver imagen completa';
                img.setAttribute('aria-label', `Ampliar imagen: ${caption}`);
              }
            }
          }
        };

        const markImgFallback = () => {
          container.classList.remove('has-media');
          img.style.display = 'none';
          img.removeAttribute('tabindex');
          img.removeAttribute('role');
        };

        if (img.complete) {
          if (img.naturalWidth > 0) {
            markImgReady();
          } else {
            markImgFallback();
          }
        } else {
          img.addEventListener('load', markImgReady, { once: true });
          img.addEventListener('error', markImgFallback, { once: true });
        }
      }

      if (video) {
        const source = video.querySelector('source');

        const markVideoReady = () => {
          video.dataset.ready = 'true';
          video.style.display = '';
          container.classList.add('has-media');
          video.play().catch(() => {});
          if (videoVisibilityObserver) {
            videoVisibilityObserver.observe(video);
          }
        };

        const markVideoFallback = () => {
          video.dataset.ready = '';
          container.classList.remove('has-media');
          video.style.display = 'none';
        };

        if (video.readyState >= 2) {
          markVideoReady();
        } else {
          video.addEventListener('loadeddata', markVideoReady, { once: true });
          video.addEventListener('canplay', markVideoReady, { once: true });
        }

        video.addEventListener('error', markVideoFallback);
        if (source) {
          source.addEventListener('error', markVideoFallback);
        }
      }
    });
  }

  /* --------------------------------------------------------------------------
     3. REVELADO PROGRESIVO AL SCROLL (Estilo Dune: Spice Wars)
     -------------------------------------------------------------------------- */
  function initScrollReveal(reducedMotion) {
    const revealItems = document.querySelectorAll('[data-reveal]');
    if (!revealItems.length) return;

    document.documentElement.classList.add('fx-ready');

    if (reducedMotion || typeof window.IntersectionObserver !== 'function') {
      revealItems.forEach((el) => el.classList.add('is-revealed'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            obs.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.12,
        rootMargin: '0px 0px -48px 0px'
      }
    );

    revealItems.forEach((el) => observer.observe(el));
  }

  /* --------------------------------------------------------------------------
     4. VISOR MODAL (LIGHTBOX) ACCESIBLE PARA IMÁGENES COMPLETAS
     Soporta clic en imagen, flechas laterales, ArrowLeft/ArrowRight, swipe
     móvil, cierre con botón × / clic fuera / Escape y restauración de foco.
     -------------------------------------------------------------------------- */
  function initLightbox() {
    const modal = document.getElementById('lightbox-modal');
    if (!modal) return;

    const dialog = modal.querySelector('.lightbox__dialog');
    const imgEl = document.getElementById('lightbox-image');
    const captionEl = document.getElementById('lightbox-caption');
    const counterEl = document.getElementById('lightbox-counter');
    const prevBtn = document.getElementById('lightbox-prev');
    const nextBtn = document.getElementById('lightbox-next');
    const closeBtn = document.getElementById('lightbox-close');
    const closeTriggers = modal.querySelectorAll('[data-lightbox-close]');
    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    let activeItems = [];
    let currentIndex = 0;
    let isOpen = false;
    let lastTriggerEl = null;
    let closeTimer = null;
    let switchTimer = null;

    function getAvailableLightboxItems() {
      const candidates = Array.from(document.querySelectorAll('[data-lightbox-item]'));
      return candidates.filter((item) => {
        if (item.tagName !== 'IMG') return false;
        const container = item.closest('[data-media-container]');
        const containerReady = container ? container.classList.contains('has-media') : true;
        return containerReady && item.complete && item.naturalWidth > 0;
      });
    }

    function renderCurrentItem(animateSwitch) {
      if (!activeItems.length || !imgEl) return;

      const total = activeItems.length;
      currentIndex = ((currentIndex % total) + total) % total;
      const targetImg = activeItems[currentIndex];
      const nextSrc = targetImg.currentSrc || targetImg.src;
      const nextAlt = targetImg.alt || 'Vista ampliada de DEATH SONG: El Último Eco';
      const nextCaption = targetImg.dataset.lightboxCaption || targetImg.alt || '';

      const applyContent = () => {
        imgEl.src = nextSrc;
        imgEl.alt = nextAlt;
        if (captionEl) captionEl.textContent = nextCaption;
        if (counterEl) counterEl.textContent = `${currentIndex + 1} / ${total}`;
      };

      if (animateSwitch && !reducedMotionQuery.matches) {
        window.clearTimeout(switchTimer);
        imgEl.classList.add('is-switching');
        switchTimer = window.setTimeout(() => {
          applyContent();
          imgEl.classList.remove('is-switching');
        }, 120);
      } else {
        imgEl.classList.remove('is-switching');
        applyContent();
      }

      const disableNav = total <= 1;
      if (prevBtn) prevBtn.disabled = disableNav;
      if (nextBtn) nextBtn.disabled = disableNav;
    }

    function openLightbox(triggerImg) {
      activeItems = getAvailableLightboxItems();
      const idx = activeItems.indexOf(triggerImg);
      if (idx === -1) return;

      window.clearTimeout(closeTimer);
      lastTriggerEl = document.activeElement instanceof HTMLElement ? document.activeElement : triggerImg;
      currentIndex = idx;
      isOpen = true;

      renderCurrentItem(false);

      modal.hidden = false;
      modal.setAttribute('aria-hidden', 'false');
      document.body.classList.add('is-lightbox-open');

      window.requestAnimationFrame(() => {
        modal.classList.add('is-open');
        if (closeBtn) {
          closeBtn.focus({ preventScroll: true });
        }
      });
    }

    function closeLightbox() {
      if (!isOpen) return;
      isOpen = false;

      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('is-lightbox-open');

      const finishClose = () => {
        if (isOpen) return;
        modal.hidden = true;
        if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
          lastTriggerEl.focus({ preventScroll: true });
        }
        lastTriggerEl = null;
      };

      if (reducedMotionQuery.matches) {
        finishClose();
      } else {
        window.clearTimeout(closeTimer);
        closeTimer = window.setTimeout(finishClose, 260);
      }
    }

    function stepLightbox(delta) {
      if (!isOpen || activeItems.length <= 1) return;
      currentIndex += delta;
      renderCurrentItem(true);
    }

    // Delegación de clics y teclado en cualquier imagen cargada [data-lightbox-item]
    document.addEventListener('click', (event) => {
      if (isOpen) return;

      const directImg = event.target.closest('img[data-lightbox-item]');
      let candidateImg = directImg;

      if (!candidateImg) {
        const frame = event.target.closest('.media-frame--zoomable.has-media, .codex-sketch-frame.has-media');
        if (frame) {
          candidateImg = frame.querySelector('img[data-lightbox-item]');
        }
      }

      if (candidateImg && candidateImg.complete && candidateImg.naturalWidth > 0) {
        event.preventDefault();
        openLightbox(candidateImg);
      }
    });

    document.addEventListener('keydown', (event) => {
      if (isOpen) {
        if (event.key === 'Escape') {
          event.preventDefault();
          closeLightbox();
        } else if (event.key === 'ArrowLeft') {
          event.preventDefault();
          stepLightbox(-1);
        } else if (event.key === 'ArrowRight') {
          event.preventDefault();
          stepLightbox(1);
        } else if (event.key === 'Tab') {
          // Mantener el foco dentro del visor modal
          const focusables = [closeBtn, prevBtn, nextBtn].filter(
            (el) => el && !el.disabled
          );
          if (focusables.length > 0) {
            const first = focusables[0];
            const last = focusables[focusables.length - 1];
            if (event.shiftKey && document.activeElement === first) {
              event.preventDefault();
              last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
              event.preventDefault();
              first.focus();
            }
          }
        }
        return;
      }

      // Abrir con Enter o Espacio cuando una imagen ampliable tiene foco
      if ((event.key === 'Enter' || event.key === ' ') && document.activeElement) {
        const focusedImg = document.activeElement.matches('img[data-lightbox-item]')
          ? document.activeElement
          : null;
        if (focusedImg && focusedImg.complete && focusedImg.naturalWidth > 0) {
          event.preventDefault();
          openLightbox(focusedImg);
        }
      }
    });

    if (prevBtn) {
      prevBtn.addEventListener('click', () => stepLightbox(-1));
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', () => stepLightbox(1));
    }

    closeTriggers.forEach((trigger) => {
      trigger.addEventListener('click', (event) => {
        event.preventDefault();
        closeLightbox();
      });
    });

    // Cerrar también al hacer clic en el espacio vacío del diálogo fuera de imagen/botones
    if (dialog) {
      dialog.addEventListener('click', (event) => {
        if (event.target === dialog) {
          closeLightbox();
        }
      });

      // Navegación táctil (swipe horizontal) en móviles
      let touchStartX = 0;
      let touchStartY = 0;

      dialog.addEventListener(
        'touchstart',
        (event) => {
          if (!isOpen || event.touches.length !== 1) return;
          touchStartX = event.touches[0].clientX;
          touchStartY = event.touches[0].clientY;
        },
        { passive: true }
      );

      dialog.addEventListener(
        'touchend',
        (event) => {
          if (!isOpen || !event.changedTouches.length) return;
          const dx = event.changedTouches[0].clientX - touchStartX;
          const dy = event.changedTouches[0].clientY - touchStartY;

          if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) {
            if (dx < 0) {
              stepLightbox(1);
            } else {
              stepLightbox(-1);
            }
          }
        },
        { passive: true }
      );
    }
  }

  /* --------------------------------------------------------------------------
     5. MOTOR MAESTRO DE SCROLL:
        - Efecto Telón del Hero + revelación suave del fondo animado continuo
        - Barra de navegación fija contextual
        - Marcos circulares giratorios bidireccionales con inercia (Dune)
        - Códice 3D fijo/anclado en pantalla al girar la rueda (Banishers)
     -------------------------------------------------------------------------- */
  function initScrollEngine() {
    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mobileCodexQuery = window.matchMedia('(max-width: 900px)');

    const rootEl = document.documentElement;
    const siteNav = document.getElementById('site-nav');
    const heroEl = document.querySelector('[data-hero-curtain]');
    const curtainWrapper = document.querySelector('[data-curtain-wrapper]');
    const atmosphereBackdrop = document.getElementById('atmosphere-backdrop');
    const rotateWraps = Array.from(document.querySelectorAll('[data-rotate-frame]'));

    const codexSection = document.querySelector('[data-codex-section]');
    const codexBook = document.querySelector('[data-codex-book]');
    const codexStage = document.querySelector('.codex-stage');
    const codexLeaves = Array.from(document.querySelectorAll('[data-codex-leaf]'));
    const prevBtn = document.getElementById('codex-prev');
    const nextBtn = document.getElementById('codex-next');
    const counterEl = document.getElementById('codex-counter');
    const progressFillEl = document.getElementById('codex-progress-fill');

    const TOTAL_LEAVES = codexLeaves.length; // 4 hojas físicas = 5 pliegos (0..4)
    const TOTAL_SPREADS = TOTAL_LEAVES + 1;

    // Pausas de lectura al inicio y final del tramo anclado (Pliego I y Pliego V)
    const CODEX_LEAD_PAD = 0.08;
    const CODEX_TAIL_PAD = 0.08;

    let targetScrollY = window.scrollY || 0;
    let smoothScrollY = targetScrollY;
    let targetCodexProgress = 0;
    let smoothCodexProgress = 0;
    let manualSpread = 0;
    let lastReportedSpread = -1;
    let rafId = null;

    const frameControllers = rotateWraps.map((el) => ({
      el,
      speed: Number.parseFloat(el.dataset.rotateSpeed) || 0.24
    }));

    function isScrollCodexMode() {
      return (
        Boolean(codexSection && codexBook) &&
        !mobileCodexQuery.matches &&
        !reducedMotionQuery.matches
      );
    }

    function updateCodexUI(spreadIndex, continuousProgress) {
      const clampedSpread = clamp(spreadIndex, 0, TOTAL_SPREADS - 1);

      if (codexBook && clampedSpread !== lastReportedSpread) {
        codexBook.setAttribute('data-active-spread', String(clampedSpread));
        lastReportedSpread = clampedSpread;
      }

      if (counterEl) {
        const humanNum = String(clampedSpread + 1).padStart(2, '0');
        const humanTotal = String(TOTAL_SPREADS).padStart(2, '0');
        counterEl.textContent = `PLIEGO ${humanNum} / ${humanTotal}`;
      }

      if (progressFillEl) {
        const pct =
          typeof continuousProgress === 'number'
            ? 20 + clamp(continuousProgress, 0, 1) * 80
            : ((clampedSpread + 1) / TOTAL_SPREADS) * 100;
        progressFillEl.style.width = `${pct.toFixed(1)}%`;
      }

      if (prevBtn) {
        prevBtn.disabled = clampedSpread <= 0;
      }
      if (nextBtn) {
        nextBtn.disabled = clampedSpread >= TOTAL_SPREADS - 1;
      }
    }

    /**
     * Traduce el progreso vertical [0..1] en 4 giros fluidos de hoja 3D
     * con pausas suaves de lectura en cada pliego antes de girar el siguiente.
     */
    function renderCodexLeaves(progress) {
      if (!TOTAL_LEAVES) return;

      const activeRange = Math.max(0.01, 1 - CODEX_LEAD_PAD - CODEX_TAIL_PAD);
      const normalized = clamp((progress - CODEX_LEAD_PAD) / activeRange, 0, 1);
      const totalTurn = normalized * TOTAL_LEAVES;

      for (let i = 0; i < TOTAL_LEAVES; i += 1) {
        const leaf = codexLeaves[i];
        // Cada tramo dedica un respiro de lectura al inicio/fin y gira suavemente en el centro
        const segment = clamp(totalTurn - i, 0, 1);
        const turnLocal = clamp((segment - 0.14) / 0.72, 0, 1);
        const eased = reducedMotionQuery.matches
          ? turnLocal >= 0.5
            ? 1
            : 0
          : easeInOutCubic(turnLocal);

        const rotationDeg = -180 * eased;
        const foldShadow = Math.sin(eased * Math.PI);

        let zIndex;
        if (eased > 0.01 && eased < 0.99) {
          zIndex = TOTAL_LEAVES + 4; // Hoja en pleno giro siempre visible encima
        } else if (eased >= 0.99) {
          zIndex = i + 1; // Pila izquierda (hojas ya pasadas)
        } else {
          zIndex = TOTAL_LEAVES - i; // Pila derecha (hojas por leer)
        }

        leaf.style.setProperty('--leaf-rot', `${rotationDeg.toFixed(2)}deg`);
        leaf.style.setProperty('--leaf-shadow', foldShadow.toFixed(3));
        leaf.style.setProperty('--leaf-z', String(zIndex));
      }
    }

    function computeCodexScrollProgress() {
      if (!codexSection) return 0;
      const rect = codexSection.getBoundingClientRect();
      const scrollable = Math.max(1, codexSection.offsetHeight - window.innerHeight);
      return clamp(-rect.top / scrollable, 0, 1);
    }

    function goToCodexSpread(targetIndex) {
      const clamped = clamp(targetIndex, 0, TOTAL_SPREADS - 1);

      if (isScrollCodexMode()) {
        const rect = codexSection.getBoundingClientRect();
        const sectionTop = window.scrollY + rect.top;
        const scrollable = Math.max(1, codexSection.offsetHeight - window.innerHeight);
        const activeRange = 1 - CODEX_LEAD_PAD - CODEX_TAIL_PAD;

        let targetNorm;
        if (clamped === 0) {
          targetNorm = CODEX_LEAD_PAD * 0.45;
        } else if (clamped === TOTAL_LEAVES) {
          targetNorm = 1 - CODEX_TAIL_PAD * 0.45;
        } else {
          // Aterriza justo en el centro de la pausa de lectura del pliego elegido
          targetNorm = CODEX_LEAD_PAD + (clamped / TOTAL_LEAVES) * activeRange;
        }

        window.scrollTo({
          top: sectionTop + targetNorm * scrollable,
          behavior: 'smooth'
        });
      } else {
        manualSpread = clamped;
        const discreteProgress =
          manualSpread === 0
            ? 0
            : manualSpread === TOTAL_LEAVES
              ? 1
              : CODEX_LEAD_PAD +
                (manualSpread / TOTAL_LEAVES) * (1 - CODEX_LEAD_PAD - CODEX_TAIL_PAD);
        renderCodexLeaves(discreteProgress);
        updateCodexUI(manualSpread);
      }
    }

    function applyEffects(currentY, codexProg) {
      const reduced = reducedMotionQuery.matches;

      // 1) Barra de navegación contextual
      if (siteNav) {
        const navThreshold = Math.max(220, window.innerHeight * 0.55);
        siteNav.classList.toggle('is-visible', targetScrollY > navThreshold);
      }

      // 2) Efecto Telón del Hero + revelación continua del fondo animado fijo
      if (heroEl) {
        if (reduced) {
          heroEl.style.setProperty('--hero-dim', '0');
          heroEl.style.setProperty('--hero-scale', '1');
          heroEl.style.setProperty('--hero-clip', '0%');
          if (atmosphereBackdrop) {
            atmosphereBackdrop.style.opacity = '1';
          }
        } else {
          const heroRect = heroEl.getBoundingClientRect();
          const heroHeight = Math.max(1, heroRect.height || window.innerHeight);

          // Progreso exacto en que <main> cubre al Hero desde abajo
          let coverProgress;
          if (curtainWrapper) {
            const mainRect = curtainWrapper.getBoundingClientRect();
            coverProgress = clamp((heroRect.bottom - mainRect.top) / heroHeight, 0, 1);
          } else {
            coverProgress = clamp(currentY / heroHeight, 0, 1);
          }

          const heroDim = clamp(currentY / heroHeight, 0, 1);
          const heroScale = 1 + heroDim * 0.055;
          const clipPct = coverProgress * 100;

          heroEl.style.setProperty('--hero-dim', heroDim.toFixed(4));
          heroEl.style.setProperty('--hero-scale', heroScale.toFixed(4));
          heroEl.style.setProperty('--hero-clip', `${clipPct.toFixed(2)}%`);

          // Oculta la niebla en el tope inicial y la revela suavemente al bajar,
          // manteniéndola al 100% durante todo el resto de la página.
          if (atmosphereBackdrop) {
            const backdropOpacity = clamp(coverProgress * 1.4, 0, 1);
            atmosphereBackdrop.style.opacity = backdropOpacity.toFixed(3);
          }
        }
      } else if (atmosphereBackdrop) {
        atmosphereBackdrop.style.opacity = '1';
      }

      // 3) Marcos circulares giratorios bidireccionales (Dune)
      if (!reduced) {
        const baseAngle = currentY * 0.24;
        rootEl.style.setProperty('--scroll-angle', `${baseAngle.toFixed(2)}deg`);

        for (let i = 0; i < frameControllers.length; i += 1) {
          const ctrl = frameControllers[i];
          const frameAngle = currentY * ctrl.speed;
          ctrl.el.style.setProperty('--frame-angle', `${frameAngle.toFixed(2)}deg`);
        }
      } else {
        rootEl.style.setProperty('--scroll-angle', '0deg');
      }

      // 4) Códice 3D fijo al scroll (Banishers)
      if (isScrollCodexMode()) {
        renderCodexLeaves(codexProg);
        const activeRange = Math.max(0.01, 1 - CODEX_LEAD_PAD - CODEX_TAIL_PAD);
        const normalized = clamp((codexProg - CODEX_LEAD_PAD) / activeRange, 0, 1);
        const activeSpread = Math.round(normalized * TOTAL_LEAVES);
        manualSpread = activeSpread;
        updateCodexUI(activeSpread, normalized);
      }
    }

    function tick() {
      const reduced = reducedMotionQuery.matches;

      if (reduced) {
        smoothScrollY = targetScrollY;
      } else {
        smoothScrollY = lerp(smoothScrollY, targetScrollY, 0.14);
      }

      if (isScrollCodexMode()) {
        targetCodexProgress = computeCodexScrollProgress();
        smoothCodexProgress = lerp(smoothCodexProgress, targetCodexProgress, 0.16);
      }

      applyEffects(smoothScrollY, smoothCodexProgress);

      const scrollDelta = Math.abs(targetScrollY - smoothScrollY);
      const codexDelta = isScrollCodexMode()
        ? Math.abs(targetCodexProgress - smoothCodexProgress)
        : 0;

      if (!reduced && (scrollDelta > 0.08 || codexDelta > 0.0005)) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        smoothScrollY = targetScrollY;
        if (isScrollCodexMode()) {
          smoothCodexProgress = targetCodexProgress;
        }
        applyEffects(smoothScrollY, smoothCodexProgress);
        rafId = null;
      }
    }

    function requestTick() {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(tick);
      }
    }

    window.addEventListener(
      'scroll',
      () => {
        targetScrollY = window.scrollY || 0;
        requestTick();
      },
      { passive: true }
    );

    let resizeTimer = null;
    window.addEventListener('resize', () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        targetScrollY = window.scrollY || 0;
        if (isScrollCodexMode()) {
          targetCodexProgress = computeCodexScrollProgress();
          smoothCodexProgress = targetCodexProgress;
        } else {
          goToCodexSpread(manualSpread);
        }
        requestTick();
      }, 100);
    });

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        goToCodexSpread(manualSpread - 1);
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        goToCodexSpread(manualSpread + 1);
      });
    }

    if (codexSection) {
      codexSection.addEventListener('keydown', (event) => {
        if (document.body.classList.contains('is-lightbox-open')) return;
        if (event.key === 'ArrowLeft') {
          event.preventDefault();
          goToCodexSpread(manualSpread - 1);
        } else if (event.key === 'ArrowRight') {
          event.preventDefault();
          goToCodexSpread(manualSpread + 1);
        }
      });
    }

    if (codexStage) {
      let touchStartX = 0;
      let touchStartY = 0;

      codexStage.addEventListener(
        'touchstart',
        (event) => {
          if (event.touches.length !== 1) return;
          touchStartX = event.touches[0].clientX;
          touchStartY = event.touches[0].clientY;
        },
        { passive: true }
      );

      codexStage.addEventListener(
        'touchend',
        (event) => {
          if (isScrollCodexMode() || !event.changedTouches.length) return;
          const dx = event.changedTouches[0].clientX - touchStartX;
          const dy = event.changedTouches[0].clientY - touchStartY;

          if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.2) {
            if (dx < 0) {
              goToCodexSpread(manualSpread + 1);
            } else {
              goToCodexSpread(manualSpread - 1);
            }
          }
        },
        { passive: true }
      );
    }

    const syncCodexMode = () => {
      if (isScrollCodexMode()) {
        targetCodexProgress = computeCodexScrollProgress();
        smoothCodexProgress = targetCodexProgress;
        applyEffects(smoothScrollY, smoothCodexProgress);
      } else {
        const discreteProgress =
          manualSpread === 0
            ? 0
            : manualSpread === TOTAL_LEAVES
              ? 1
              : CODEX_LEAD_PAD +
                (manualSpread / TOTAL_LEAVES) * (1 - CODEX_LEAD_PAD - CODEX_TAIL_PAD);
        renderCodexLeaves(discreteProgress);
        updateCodexUI(manualSpread);
      }
    };

    [mobileCodexQuery, reducedMotionQuery].forEach((mq) => {
      if (typeof mq.addEventListener === 'function') {
        mq.addEventListener('change', syncCodexMode);
      } else if (typeof mq.addListener === 'function') {
        mq.addListener(syncCodexMode);
      }
    });

    initScrollReveal(reducedMotionQuery.matches);
    syncCodexMode();
    applyEffects(smoothScrollY, smoothCodexProgress);
  }

  /* --------------------------------------------------------------------------
     ARRANQUE SEGURO
     -------------------------------------------------------------------------- */
  function bootstrap() {
    initScrollTopLinks();
    initMediaHandlers();
    initLightbox();
    initScrollEngine();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
  } else {
    bootstrap();
  }
})();