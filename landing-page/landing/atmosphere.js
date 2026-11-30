/* ============================================================================
   DEATH SONG: El Último Eco — landing/atmosphere.js
   Motor de Atmósfera Global (100% JavaScript nativo · Sin librerías externas):
     1. Bloque CONFIG centralizado para ajustar densidad, velocidad y colores
     2. Pocos puntos brillantes en <canvas id="fireflies-canvas"> (púrpura,
        violeta, cian, verde sutil y ~15% chispas doradas) con ritmo calmado
     3. Ajuste de devicePixelRatio (tope 2), pausa al ocultar pestaña y
        soporte completo para prefers-reduced-motion
     4. Control flotante de música ambiental (./assets/media/ambient-cave.mp3)
     5. Inicialización segura de Lucide Icons
   ============================================================================ */

(() => {
  'use strict';

  /* --------------------------------------------------------------------------
     CONFIGURACIÓN CENTRALIZADA (Modifica estos valores para ajustar el efecto)
     -------------------------------------------------------------------------- */
  const CONFIG = {
    // Densidad de puntos brillantes según ancho de pantalla
    particleCount: {
      mobile: 16,   // < 640px
      tablet: 20,   // 640px – 1099px
      desktop: 25   // >= 1100px
    },

    // Ritmo de movimiento y tamaño (valores bajos = más calmado y elegante)
    speedScale: 0.58,         // Multiplicador general de velocidad de deriva
    driftAmplitude: 14,       // Oscilación sinusoidal horizontal/vertical (px)
    parallaxStrength: 0.085,  // Desplazamiento sutil al hacer scroll
    minRadius: 1.2,           // Radio mínimo del núcleo (px)
    maxRadius: 2.5,           // Radio máximo del núcleo (px)
    glowMultiplier: 5.8,      // Tamaño del halo suave alrededor de cada punto
    maxDpr: 2,                // Límite de devicePixelRatio para rendimiento fluido

    // Proporción de colores (debe sumar 1.00; amarillo/dorado limitado a ~15%)
    colorWeights: {
      purple: 0.28,   // Púrpura luminoso
      violet: 0.22,   // Violeta profundo
      cyan: 0.24,     // Cian espectral
      emerald: 0.11,  // Verde esmeralda / teal sutil
      amber: 0.15     // Amarillo / dorado puntual (~15%)
    },

    // Audio ambiental opcional del escaparate
    audio: {
      targetVolume: 0.34,
      fadeInMs: 1200,
      fadeOutMs: 650
    }
  };

  /* --------------------------------------------------------------------------
     1. INICIALIZACIÓN DE ÍCONOS VECTORIALES (Lucide Icons)
     -------------------------------------------------------------------------- */
  function initLucideIcons() {
    try {
      if (window.lucide && typeof window.lucide.createIcons === 'function') {
        window.lucide.createIcons();
      }
    } catch (error) {
      console.warn('[DEATH SONG] No se pudieron inicializar Lucide Icons:', error);
    }
  }

  /* --------------------------------------------------------------------------
     2. MOTOR DE PUNTOS BRILLANTES EN CANVAS (Efecto estilo Avowed)
     -------------------------------------------------------------------------- */
  function initFirefliesCanvas() {
    const canvas = document.getElementById('fireflies-canvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    // Paleta de brillos estelares en armonía con la niebla de base.css
    const PALETTE = {
      purple: {
        core: 'rgba(246, 232, 255, 1)',
        mid: 'rgba(192, 132, 252, 0.56)',
        outer: 'rgba(168, 85, 247, 0)'
      },
      violet: {
        core: 'rgba(237, 224, 255, 1)',
        mid: 'rgba(139, 92, 246, 0.54)',
        outer: 'rgba(109, 40, 217, 0)'
      },
      cyan: {
        core: 'rgba(230, 252, 255, 1)',
        mid: 'rgba(34, 211, 238, 0.56)',
        outer: 'rgba(14, 116, 144, 0)'
      },
      emerald: {
        core: 'rgba(220, 255, 248, 1)',
        mid: 'rgba(45, 212, 191, 0.48)',
        outer: 'rgba(20, 184, 166, 0)'
      },
      amber: {
        core: 'rgba(255, 244, 214, 1)',
        mid: 'rgba(245, 176, 65, 0.54)',
        outer: 'rgba(232, 150, 30, 0)'
      }
    };

    // Construcción de tabla acumulativa según CONFIG.colorWeights
    const weightedPalette = (() => {
      const entries = [
        { weight: CONFIG.colorWeights.purple, color: PALETTE.purple },
        { weight: CONFIG.colorWeights.violet, color: PALETTE.violet },
        { weight: CONFIG.colorWeights.cyan, color: PALETTE.cyan },
        { weight: CONFIG.colorWeights.emerald, color: PALETTE.emerald },
        { weight: CONFIG.colorWeights.amber, color: PALETTE.amber }
      ];
      const total = entries.reduce((sum, item) => sum + Math.max(0, item.weight), 0) || 1;
      let acc = 0;
      return entries.map((item) => {
        acc += Math.max(0, item.weight) / total;
        return { threshold: acc, color: item.color };
      });
    })();

    let width = 0;
    let height = 0;
    let dpr = 1;
    let particles = [];
    let rafId = null;
    let isRunning = false;
    let lastTimestamp = 0;
    let elapsedTime = 0;

    let targetScrollY = window.scrollY || 0;
    let smoothScrollY = targetScrollY;

    function rand(min, max) {
      return min + Math.random() * (max - min);
    }

    function getDesiredParticleCount() {
      const vw = window.innerWidth || 1280;
      if (vw < 640) return CONFIG.particleCount.mobile;
      if (vw < 1100) return CONFIG.particleCount.tablet;
      return CONFIG.particleCount.desktop;
    }

    function pickColor() {
      const roll = Math.random();
      for (let i = 0; i < weightedPalette.length; i += 1) {
        if (roll <= weightedPalette[i].threshold) {
          return weightedPalette[i].color;
        }
      }
      return PALETTE.purple;
    }

    function createParticle() {
      const depth = rand(0.4, 1.0);
      const speed = CONFIG.speedScale;

      return {
        x: rand(0, width || window.innerWidth),
        y: rand(0, height || window.innerHeight),
        baseRadius: rand(CONFIG.minRadius, CONFIG.maxRadius) * (0.7 + depth * 0.45),
        glowScale: rand(CONFIG.glowMultiplier * 0.8, CONFIG.glowMultiplier * 1.15),
        vx: rand(-5.5, 5.5) * depth * speed,
        vy: rand(-10.5, -3.2) * depth * speed,
        waveAmpX: rand(CONFIG.driftAmplitude * 0.55, CONFIG.driftAmplitude * 1.25) * depth,
        waveAmpY: rand(CONFIG.driftAmplitude * 0.25, CONFIG.driftAmplitude * 0.6) * depth,
        waveFreqX: rand(0.2, 0.55),
        waveFreqY: rand(0.16, 0.42),
        wavePhaseX: rand(0, Math.PI * 2),
        wavePhaseY: rand(0, Math.PI * 2),
        pulseFreq: rand(0.42, 1.18),
        pulsePhase: rand(0, Math.PI * 2),
        minAlpha: rand(0.16, 0.34),
        maxAlpha: rand(0.62, 0.94),
        parallax: CONFIG.parallaxStrength * depth,
        color: pickColor()
      };
    }

    function wrapCoordinate(value, limit, margin) {
      const span = limit + margin * 2;
      return ((((value + margin) % span) + span) % span) - margin;
    }

    function resizeCanvas() {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, CONFIG.maxDpr);

      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const desiredCount = getDesiredParticleCount();
      if (particles.length === 0) {
        particles = Array.from({ length: desiredCount }, createParticle);
      } else if (particles.length < desiredCount) {
        while (particles.length < desiredCount) {
          particles.push(createParticle());
        }
      } else if (particles.length > desiredCount) {
        particles.length = desiredCount;
      }

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        if (p.x > width) p.x = rand(0, width);
        if (p.y > height) p.y = rand(0, height);
      }

      if (reducedMotionQuery.matches) {
        renderFrame(0);
      }
    }

    function renderFrame(dt) {
      ctx.clearRect(0, 0, width, height);

      smoothScrollY += (targetScrollY - smoothScrollY) * 0.06;
      elapsedTime += dt;

      const margin = 32;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];

        if (dt > 0) {
          const swayX = Math.sin(elapsedTime * p.waveFreqX + p.wavePhaseX) * p.waveAmpX;
          const swayY = Math.cos(elapsedTime * p.waveFreqY + p.wavePhaseY) * p.waveAmpY;
          p.x = wrapCoordinate(p.x + (p.vx + swayX * 0.32) * dt, width, margin);
          p.y = wrapCoordinate(p.y + (p.vy + swayY * 0.18) * dt, height, margin);
        }

        const drawX = p.x;
        const drawY = wrapCoordinate(p.y - smoothScrollY * p.parallax, height, margin);

        const twinkle = 0.5 + 0.5 * Math.sin(elapsedTime * p.pulseFreq + p.pulsePhase);
        const alpha = p.minAlpha + (p.maxAlpha - p.minAlpha) * twinkle;
        const radius = p.baseRadius * (0.9 + twinkle * 0.24);
        const haloRadius = radius * p.glowScale;

        const gradient = ctx.createRadialGradient(drawX, drawY, 0, drawX, drawY, haloRadius);
        gradient.addColorStop(0, p.color.core);
        gradient.addColorStop(0.28, p.color.mid);
        gradient.addColorStop(1, p.color.outer);

        ctx.globalAlpha = alpha;
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(drawX, drawY, haloRadius, 0, Math.PI * 2);
        ctx.fill();

        // Núcleo estelar nítido
        ctx.globalAlpha = Math.min(1, alpha * 1.12);
        ctx.fillStyle = p.color.core;
        ctx.beginPath();
        ctx.arc(drawX, drawY, Math.max(0.85, radius * 0.54), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    function animate(timestamp) {
      if (!isRunning) return;

      if (!lastTimestamp) lastTimestamp = timestamp;
      const dt = Math.min((timestamp - lastTimestamp) / 1000, 0.05);
      lastTimestamp = timestamp;

      renderFrame(dt);
      rafId = window.requestAnimationFrame(animate);
    }

    function startLoop() {
      if (isRunning || reducedMotionQuery.matches || document.hidden) return;
      isRunning = true;
      lastTimestamp = 0;
      rafId = window.requestAnimationFrame(animate);
    }

    function stopLoop() {
      isRunning = false;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    window.addEventListener(
      'scroll',
      () => {
        targetScrollY = window.scrollY || 0;
      },
      { passive: true }
    );

    let resizeTimer = null;
    window.addEventListener('resize', () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resizeCanvas, 120);
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        stopLoop();
      } else {
        startLoop();
      }
    });

    const onReducedMotionChange = () => {
      if (reducedMotionQuery.matches) {
        stopLoop();
        renderFrame(0);
      } else {
        startLoop();
      }
    };

    if (typeof reducedMotionQuery.addEventListener === 'function') {
      reducedMotionQuery.addEventListener('change', onReducedMotionChange);
    } else if (typeof reducedMotionQuery.addListener === 'function') {
      reducedMotionQuery.addListener(onReducedMotionChange);
    }

    resizeCanvas();
    if (reducedMotionQuery.matches) {
      renderFrame(0);
    } else {
      startLoop();
    }
  }

  /* --------------------------------------------------------------------------
     3. CONTROL DE MÚSICA AMBIENTAL CON FADE-IN / FADE-OUT SUAVE
     -------------------------------------------------------------------------- */
  function initAmbientAudio() {
    const audio = document.getElementById('ambient-audio');
    const toggleBtn = document.getElementById('audio-toggle');
    if (!audio || !toggleBtn) return;

    const labelEl = toggleBtn.querySelector('.audio-toggle__label');
    const sourceEl = audio.querySelector('source');

    let isPlaying = false;
    let isMissingAsset = false;
    let fadeRafId = null;
    let labelResetTimer = null;

    audio.volume = 0;

    function updateButtonUI(playing) {
      toggleBtn.classList.toggle('is-playing', playing);
      toggleBtn.setAttribute('aria-pressed', String(playing));
      toggleBtn.setAttribute(
        'aria-label',
        playing
          ? 'Silenciar música ambiental de la caverna'
          : 'Activar música ambiental de la caverna'
      );
    }

    function notifyMissingAudio() {
      isPlaying = false;
      updateButtonUI(false);
      toggleBtn.title = 'Agrega ./assets/media/ambient-cave.mp3 para activar la pista ambiental';

      if (labelEl) {
        labelEl.textContent = 'Sin MP3 aún';
        window.clearTimeout(labelResetTimer);
        labelResetTimer = window.setTimeout(() => {
          labelEl.textContent = 'Eco Ambiental';
        }, 2600);
      }
    }

    function fadeVolume(fromVol, toVol, durationMs, onComplete) {
      if (fadeRafId !== null) {
        window.cancelAnimationFrame(fadeRafId);
        fadeRafId = null;
      }

      const startTime = performance.now();

      function step(now) {
        const progress = Math.min(1, (now - startTime) / durationMs);
        const eased = progress * (2 - progress);
        const nextVol = fromVol + (toVol - fromVol) * eased;
        audio.volume = Math.max(0, Math.min(1, nextVol));

        if (progress < 1) {
          fadeRafId = window.requestAnimationFrame(step);
        } else {
          fadeRafId = null;
          if (typeof onComplete === 'function') onComplete();
        }
      }

      fadeRafId = window.requestAnimationFrame(step);
    }

    const markMissing = () => {
      isMissingAsset = true;
      if (isPlaying) {
        notifyMissingAudio();
      }
    };

    audio.addEventListener('error', markMissing);
    if (sourceEl) {
      sourceEl.addEventListener('error', markMissing);
    }

    audio.addEventListener('canplay', () => {
      isMissingAsset = false;
    });

    toggleBtn.addEventListener('click', async () => {
      if (!isPlaying) {
        if (isMissingAsset) {
          notifyMissingAudio();
          return;
        }

        try {
          audio.volume = 0;
          const playPromise = audio.play();
          if (playPromise !== undefined) {
            await playPromise;
          }
          isPlaying = true;
          updateButtonUI(true);
          fadeVolume(0, CONFIG.audio.targetVolume, CONFIG.audio.fadeInMs);
        } catch (_error) {
          isMissingAsset = true;
          notifyMissingAudio();
        }
      } else {
        isPlaying = false;
        updateButtonUI(false);
        fadeVolume(audio.volume, 0, CONFIG.audio.fadeOutMs, () => {
          try {
            audio.pause();
          } catch (_error) {
            // Silencioso
          }
        });
      }
    });

    document.addEventListener('visibilitychange', () => {
      if (!isPlaying) return;
      if (document.hidden) {
        fadeVolume(audio.volume, 0, 300, () => {
          try {
            audio.pause();
          } catch (_error) {
            // Silencioso
          }
        });
      } else {
        audio
          .play()
          .then(() => {
            fadeVolume(audio.volume, CONFIG.audio.targetVolume, 600);
          })
          .catch(() => {
            isPlaying = false;
            updateButtonUI(false);
          });
      }
    });
  }

  /* --------------------------------------------------------------------------
     ARRANQUE SEGURO
     -------------------------------------------------------------------------- */
  function bootstrap() {
    initLucideIcons();
    initFirefliesCanvas();
    initAmbientAudio();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
  } else {
    bootstrap();
  }
})();