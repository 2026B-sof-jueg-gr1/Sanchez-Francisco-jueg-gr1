// src/systems/CaveEnvironment.js
import { GAME_HEIGHT } from '../constants.js';

/**
 * Módulo responsable de renderizar el entorno subterráneo de DEATH SONG: El Último Eco.
 * Genera proceduralmente paredes de caverna en paralaje, estalactitas, raíces luminosas
 * y cúmulos de hongos bioluminiscentes que iluminan la cueva sin assets externos.
 */
export class CaveEnvironment {
    constructor(scene) {
        this.scene = scene;
        this.objects = [];
    }

    /**
     * Limpia todos los elementos gráficos y tweens del escenario actual al cambiar de sala.
     */
    clear() {
        for (const obj of this.objects) {
            if (obj && typeof obj.destroy === 'function') {
                this.scene.tweens.killTweensOf(obj);
                obj.destroy();
            }
        }
        this.objects = [];
    }

    /**
     * Dibuja el fondo profundo de la caverna en capas con paralaje sutil.
     */
    buildCaveBackdrop(roomWidth, accentColor = 0x22d3ee) {
        // Capa 1: Roca profunda lejana con grietas tenues
        const farGfx = this.scene.add.graphics();
        farGfx.setScrollFactor(0.18);
        farGfx.setDepth(-20);

        // Bóveda superior lejana
        farGfx.fillStyle(0x09111f, 0.95);
        farGfx.beginPath();
        farGfx.moveTo(-80, 0);
        for (let x = -80; x <= roomWidth + 120; x += 95) {
            const drop = 70 + Math.abs(Math.sin(x * 0.015)) * 75;
            farGfx.lineTo(x, drop);
        }
        farGfx.lineTo(roomWidth + 120, 0);
        farGfx.closePath();
        farGfx.fillPath();

        // Siluetas de pilares rocosos lejanos
        for (let x = 90; x < roomWidth; x += 260) {
            const w = 68 + ((x * 7) % 40);
            farGfx.fillStyle(0x0a1322, 0.72);
            farGfx.beginPath();
            farGfx.moveTo(x - w * 0.6, GAME_HEIGHT);
            farGfx.lineTo(x - w * 0.35, 140);
            farGfx.lineTo(x - w * 0.55, 0);
            farGfx.lineTo(x + w * 0.55, 0);
            farGfx.lineTo(x + w * 0.35, 160);
            farGfx.lineTo(x + w * 0.6, GAME_HEIGHT);
            farGfx.closePath();
            farGfx.fillPath();

            // Sutil veta mineral bioluminiscente en la roca lejana
            farGfx.lineStyle(1.5, accentColor, 0.14);
            farGfx.lineBetween(x - 6, 120, x + 8, 360);
        }
        this.objects.push(farGfx);

        // Capa 2: Estalactitas de techo cercanas para enmarcar la cueva
        this.createStalactiteCeiling(roomWidth, accentColor);

        // Capa 3: Resplandor abisal sutil en la parte inferior de los fosos
        const chasmGlow = this.scene.add.rectangle(
            roomWidth / 2,
            GAME_HEIGHT - 6,
            roomWidth,
            34,
            accentColor,
            0.07
        );
        chasmGlow.setDepth(-14);
        this.objects.push(chasmGlow);
    }

    /**
     * Genera estalactitas irregulares colgando del techo de la caverna.
     */
    createStalactiteCeiling(roomWidth, accentColor) {
        const gfx = this.scene.add.graphics();
        gfx.setScrollFactor(0.55);
        gfx.setDepth(-12);

        gfx.fillStyle(0x0d1626, 0.96);
        gfx.fillRect(0, 0, roomWidth, 24);

        let x = 20;
        let idx = 0;
        while (x < roomWidth) {
            const width = 26 + ((idx * 19) % 34);
            const length = 34 + ((idx * 37) % 72);

            // Cuerpo principal de la estalactita
            gfx.fillStyle(0x0e1829, 0.96);
            gfx.fillTriangle(x, 16, x + width, 16, x + width * 0.48, 16 + length);

            // Borde sutil iluminado por la bioluminiscencia inferior
            gfx.lineStyle(1, accentColor, 0.18);
            gfx.lineBetween(x + width * 0.48, 16 + length, x + width * 0.8, 22);

            x += width + 18 + ((idx * 13) % 44);
            idx++;
        }

        this.objects.push(gfx);
    }

    /**
     * Dibuja un arco natural de piedra subterránea con grabados antiguos tenues.
     */
    createCaveRockArch(x, y, width, height, scrollFactor = 0.82) {
        const gfx = this.scene.add.graphics();
        gfx.setScrollFactor(scrollFactor);
        gfx.setDepth(-10);

        const left = x - width / 2;
        const right = x + width / 2;
        const top = y - height / 2;
        const bottom = y + height / 2;

        // Columnas naturales de roca irregular
        gfx.fillStyle(0x111c2d, 0.88);
        gfx.fillRect(left, top + 54, 24, height - 54);
        gfx.fillRect(right - 24, top + 54, 24, height - 54);

        // Arco irregular de caverna tallado
        gfx.fillStyle(0x0f1928, 0.92);
        gfx.beginPath();
        gfx.moveTo(left, top + 72);
        gfx.lineTo(left + 18, top + 14);
        gfx.lineTo(x, top);
        gfx.lineTo(right - 18, top + 14);
        gfx.lineTo(right, top + 72);
        gfx.lineTo(right - 22, top + 72);
        gfx.lineTo(x, top + 28);
        gfx.lineTo(left + 22, top + 72);
        gfx.closePath();
        gfx.fillPath();

        // Grieta/runa mineral tenue
        gfx.lineStyle(1.5, 0x2dd4bf, 0.22);
        gfx.strokeCircle(x, top + 16, 8);

        this.objects.push(gfx);
        return gfx;
    }

    /**
     * Crea raíces colgantes con gotas/esporas bioluminiscentes desde el techo.
     */
    createGlowingVine(x, length, color = 0x2dd4bf) {
        const gfx = this.scene.add.graphics();
        gfx.setDepth(-7);

        gfx.lineStyle(2, 0x1e3a3a, 0.85);
        gfx.beginPath();
        gfx.moveTo(x, 0);
        gfx.lineTo(x + 5, length * 0.45);
        gfx.lineTo(x - 4, length);
        gfx.strokePath();

        const tip = this.scene.add.circle(x - 4, length, 3.5, color, 0.95);
        tip.setDepth(-6);

        const halo = this.scene.add.circle(x - 4, length, 16, color, 0.16);
        halo.setDepth(-8);

        this.scene.tweens.add({
            targets: [tip, halo],
            alpha: 0.45,
            scaleX: 1.25,
            scaleY: 1.25,
            yoyo: true,
            repeat: -1,
            duration: Phaser.Math.Between(1400, 2300),
            ease: 'Sine.easeInOut'
        });

        this.objects.push(gfx, tip, halo);
    }

    /**
     * Crea un cúmulo de hongos bioluminiscentes que iluminan la roca y las plataformas.
     * @param {number} x Posición X central del cúmulo
     * @param {number} groundY Superficie Y donde nacen los tallos
     * @param {string} variant 'cyan' | 'emerald' | 'indigo' | 'amber'
     * @param {number} scale Escala del cúmulo
     */
    createMushroomCluster(x, groundY, variant = 'cyan', scale = 1) {
        const palettes = {
            cyan: { cap: 0x22d3ee, rim: 0xa5f3fc, glow: 0x06b6d4, stem: 0x94a3b8 },
            emerald: { cap: 0x2dd4bf, rim: 0x99f6e4, glow: 0x14b8a6, stem: 0x94a3b8 },
            indigo: { cap: 0x818cf8, rim: 0xc7d2fe, glow: 0x6366f1, stem: 0x94a3b8 },
            amber: { cap: 0xfbbf24, rim: 0xfef08a, glow: 0xf59e0b, stem: 0xcbd5e1 }
        };
        const pal = palettes[variant] || palettes.cyan;

        // Halo ambiental grande que proyecta luz suave sobre la caverna
        const outerGlow = this.scene.add.circle(x, groundY - 14 * scale, 64 * scale, pal.glow, 0.11);
        outerGlow.setDepth(-3);

        const innerGlow = this.scene.add.circle(x, groundY - 14 * scale, 28 * scale, pal.cap, 0.22);
        innerGlow.setDepth(-2);

        const gfx = this.scene.add.graphics();
        gfx.setDepth(3);

        const mushrooms = [
            { dx: -12 * scale, h: 16 * scale, rw: 18 * scale, rh: 10 * scale, lean: -3 * scale },
            { dx: 0, h: 26 * scale, rw: 26 * scale, rh: 14 * scale, lean: 2 * scale },
            { dx: 13 * scale, h: 13 * scale, rw: 15 * scale, rh: 9 * scale, lean: 4 * scale }
        ];

        for (const m of mushrooms) {
            const baseX = x + m.dx;
            const capX = baseX + m.lean;
            const capY = groundY - m.h;

            // Tallo curvo pálido
            gfx.lineStyle(3 * scale, pal.stem, 0.9);
            gfx.beginPath();
            gfx.moveTo(baseX, groundY);
            gfx.lineTo(baseX + m.lean * 0.4, groundY - m.h * 0.55);
            gfx.lineTo(capX, capY);
            gfx.strokePath();

            // Brillo inferior de las láminas del hongo
            gfx.fillStyle(pal.rim, 0.85);
            gfx.fillEllipse(capX, capY + 2 * scale, m.rw * 0.82, m.rh * 0.45);

            // Sombrero bioluminiscente
            gfx.fillStyle(pal.cap, 0.95);
            gfx.fillEllipse(capX, capY, m.rw, m.rh);

            // Motas brillantes sobre el sombrero
            gfx.fillStyle(pal.rim, 0.95);
            gfx.fillCircle(capX - m.rw * 0.2, capY - m.rh * 0.15, 1.8 * scale);
            gfx.fillCircle(capX + m.rw * 0.18, capY - m.rh * 0.08, 1.4 * scale);
            gfx.fillCircle(capX, capY - m.rh * 0.28, 1.5 * scale);
        }

        // Pulso suave de respiración bioluminiscente
        this.scene.tweens.add({
            targets: [outerGlow, innerGlow],
            scaleX: 1.16,
            scaleY: 1.16,
            alpha: 0.07,
            yoyo: true,
            repeat: -1,
            duration: Phaser.Math.Between(1800, 3100),
            ease: 'Sine.easeInOut'
        });

        this.objects.push(outerGlow, innerGlow, gfx);
    }

    /**
     * Decora una plataforma sólida con musgo subterráneo, vetas minerales y roca irregular.
     */
    decorateCavePlatform(x, y, width, height) {
        const gfx = this.scene.add.graphics();
        gfx.setDepth(2);

        const left = x - width / 2;
        const top = y - height / 2;

        // Capa superior de musgo húmedo y borde bioluminiscente tenue
        gfx.fillStyle(0x134e4a, 0.85);
        gfx.fillRect(left + 2, top, width - 4, 5);

        gfx.lineStyle(1.5, 0x2dd4bf, 0.45);
        gfx.lineBetween(left + 4, top + 1, left + width - 4, top + 1);

        // Pequeñas grietas minerales dentro del bloque de roca
        gfx.lineStyle(1, 0x334155, 0.55);
        for (let sx = left + 26; sx < left + width - 20; sx += 58) {
            gfx.lineBetween(sx, top + 8, sx + 12, top + height - 6);
            gfx.lineBetween(sx + 12, top + height - 6, sx + 22, top + height - 10);
        }

        // Borde inferior rocoso dentado en plataformas flotantes
        if (height <= 32) {
            gfx.fillStyle(0x0f172a, 0.95);
            for (let sx = left + 12; sx < left + width - 16; sx += 28) {
                const spikeH = 6 + ((Math.floor(sx) * 7) % 9);
                gfx.fillTriangle(sx, top + height, sx + 16, top + height, sx + 8, top + height + spikeH);
            }
        }

        this.objects.push(gfx);
    }
}