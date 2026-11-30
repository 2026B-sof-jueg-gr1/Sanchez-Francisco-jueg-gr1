// src/systems/VFXManager.js
import { GAME_HEIGHT } from '../constants.js';

export class VFXManager {
    constructor(scene) {
        this.scene = scene;
        this.fireflies = [];
        this.spores = [];
        this.fogLayers = [];
        this.isHitStopActive = false;
        this.hitStopTimeoutId = null;
    }

    /**
     * Genera la atmósfera viva dentro de la cueva:
     * niebla húmeda subterránea, esporas bioluminiscentes y luciérnagas con halo de luz.
     */
    spawnRoomAmbientParticles(roomWidth = 1280) {
        this.clearAmbientParticles();

        // 1. Niebla subterránea húmeda a ras de suelo
        for (let f = 0; f < 8; f++) {
            const fogX = Phaser.Math.Between(80, roomWidth - 80);
            const fogY = GAME_HEIGHT - Phaser.Math.Between(16, 60);
            const fog = this.scene.add.ellipse(
                fogX,
                fogY,
                Phaser.Math.Between(190, 340),
                Phaser.Math.Between(26, 48),
                f % 2 === 0 ? 0x0b1e2d : 0x0c1626,
                0.34
            );
            fog.setDepth(-4);
            fog.vx = Phaser.Math.FloatBetween(-12, 12);
            fog.roomWidth = roomWidth;
            this.fogLayers.push(fog);
        }

        // 2. Luciérnagas doradas y cian flotando con luz propia
        const fireflyCount = 24;
        for (let i = 0; i < fireflyCount; i++) {
            const x = Phaser.Math.Between(30, roomWidth - 30);
            const y = Phaser.Math.Between(65, GAME_HEIGHT - 70);
            const isWarm = i % 3 !== 0; // Mayoría cálidas doradas, algunas cian bioluminiscentes
            const coreColor = isWarm ? 0xfef08a : 0xa5f3fc;
            const haloColor = isWarm ? 0xfbbf24 : 0x22d3ee;

            const halo = this.scene.add.circle(x, y, Phaser.Math.Between(9, 15), haloColor, 0.22);
            halo.setDepth(-3);

            const core = this.scene.add.circle(x, y, Phaser.Math.FloatBetween(1.8, 3.0), coreColor, 0.95);
            core.setDepth(-2);

            this.fireflies.push({
                core,
                halo,
                baseY: y,
                vx: Phaser.Math.FloatBetween(-16, 16),
                vy: Phaser.Math.FloatBetween(-8, 8),
                phase: Phaser.Math.FloatBetween(0, Math.PI * 2),
                pulseSpeed: Phaser.Math.FloatBetween(0.0025, 0.0055),
                roomWidth
            });
        }

        // 3. Esporas diminutas ascendiendo suavemente desde los hongos
        const sporeCount = 18;
        const sporePalette = [0x22d3ee, 0x2dd4bf, 0x818cf8];
        for (let i = 0; i < sporeCount; i++) {
            const x = Phaser.Math.Between(25, roomWidth - 25);
            const y = Phaser.Math.Between(120, GAME_HEIGHT - 30);
            const spore = this.scene.add.circle(
                x,
                y,
                Phaser.Math.FloatBetween(1.5, 2.8),
                sporePalette[i % sporePalette.length],
                0.55
            );
            spore.setDepth(-5);
            spore.vx = Phaser.Math.FloatBetween(-7, 7);
            spore.vy = Phaser.Math.FloatBetween(-18, -6);
            spore.roomWidth = roomWidth;
            this.spores.push(spore);
        }
    }

    update(time, delta) {
        const dt = delta / 1000;

        for (const fog of this.fogLayers) {
            if (!fog || !fog.active) continue;
            fog.x += fog.vx * dt;
            if (fog.x < -140) fog.x = fog.roomWidth + 140;
            if (fog.x > fog.roomWidth + 140) fog.x = -140;
        }

        // Movimiento orgánico y parpadeo suave de las luciérnagas
        for (const f of this.fireflies) {
            if (!f.core || !f.core.active) continue;

            const driftX = f.vx * dt + Math.sin(time * 0.0018 + f.phase) * 14 * dt;
            const driftY = f.vy * dt + Math.cos(time * 0.0022 + f.phase) * 12 * dt;

            f.core.x += driftX;
            f.core.y += driftY;

            if (f.core.x < 10) f.core.x = f.roomWidth - 10;
            if (f.core.x > f.roomWidth - 10) f.core.x = 10;
            if (f.core.y < 55) f.core.y = GAME_HEIGHT - 75;
            if (f.core.y > GAME_HEIGHT - 55) f.core.y = 65;

            f.halo.setPosition(f.core.x, f.core.y);

            const pulse = 0.55 + 0.45 * Math.sin(time * f.pulseSpeed + f.phase);
            f.core.setAlpha(0.4 + pulse * 0.6);
            f.halo.setAlpha(0.08 + pulse * 0.2);
            f.halo.setScale(0.85 + pulse * 0.35);
        }

        for (const s of this.spores) {
            if (!s || !s.active) continue;
            s.x += s.vx * dt + Math.sin(time * 0.002 + s.y * 0.05) * 0.14;
            s.y += s.vy * dt;

            if (s.y < 40) {
                s.y = GAME_HEIGHT - 20;
                s.x = Phaser.Math.Between(25, s.roomWidth - 25);
            }
            if (s.x < 0) s.x = s.roomWidth;
            if (s.x > s.roomWidth) s.x = 0;
        }
    }

    clearAmbientParticles() {
        for (const fog of this.fogLayers) {
            if (fog) fog.destroy();
        }
        this.fogLayers = [];

        for (const f of this.fireflies) {
            if (f.core) f.core.destroy();
            if (f.halo) f.halo.destroy();
        }
        this.fireflies = [];

        for (const s of this.spores) {
            if (s) s.destroy();
        }
        this.spores = [];
    }

    spawnDashGhost(x, y, flipX) {
        const ghost = this.scene.add.image(x, y, 'player_koda');
        ghost.setFlipX(flipX);
        ghost.setTint(0x2dd4bf);
        ghost.setAlpha(0.55);
        ghost.setDepth(17);

        this.scene.tweens.add({
            targets: ghost,
            alpha: 0,
            scaleX: 0.85,
            scaleY: 0.85,
            duration: 210,
            onComplete: () => ghost.destroy()
        });
    }

    spawnBlinkSmoke(x, y) {
        for (let i = 0; i < 10; i++) {
            const puff = this.scene.add.circle(
                x + Phaser.Math.Between(-18, 18),
                y + Phaser.Math.Between(-28, 28),
                Phaser.Math.Between(8, 16),
                i % 2 === 0 ? 0x0d111d : 0x818cf8,
                0.8
            );
            puff.setDepth(35);

            this.scene.tweens.add({
                targets: puff,
                x: puff.x + Phaser.Math.Between(-34, 34),
                y: puff.y + Phaser.Math.Between(-40, 20),
                scaleX: 1.8,
                scaleY: 1.8,
                alpha: 0,
                duration: 320,
                onComplete: () => puff.destroy()
            });
        }
    }

    /**
     * Destello armónico dorado/cian al ejecutar un Parry con el Escudo Sagrado + Hit-Stop de 65 ms.
     */
    triggerParryEffect(x, y) {
        if (this.scene.cameras && this.scene.cameras.main) {
            this.scene.cameras.main.shake(120, 0.008);
        }

        const ring = this.scene.add.circle(x, y, 14);
        ring.setStrokeStyle(4, 0x22d3ee, 1);
        ring.setDepth(50);

        const lightSeal = this.scene.add.rectangle(x, y, 20, 20);
        lightSeal.setStrokeStyle(3, 0xfbbf24, 1);
        lightSeal.setRotation(Math.PI / 4);
        lightSeal.setDepth(51);

        this.scene.tweens.add({
            targets: ring,
            scaleX: 3.8,
            scaleY: 3.8,
            alpha: 0,
            duration: 270,
            onComplete: () => ring.destroy()
        });

        this.scene.tweens.add({
            targets: lightSeal,
            scaleX: 2.5,
            scaleY: 2.5,
            rotation: Math.PI,
            alpha: 0,
            duration: 230,
            onComplete: () => lightSeal.destroy()
        });

        for (let i = 0; i < 8; i++) {
            const angle = (Math.PI * 2 * i) / 8;
            const spark = this.scene.add.circle(
                x,
                y,
                3.5,
                i % 2 === 0 ? 0x22d3ee : 0xfef08a
            );
            spark.setDepth(50);

            this.scene.tweens.add({
                targets: spark,
                x: x + Math.cos(angle) * 50,
                y: y + Math.sin(angle) * 50,
                alpha: 0,
                scaleX: 0.2,
                scaleY: 0.2,
                duration: 260,
                onComplete: () => spark.destroy()
            });
        }

        this.triggerHitStop(65);
    }

    triggerHitStop(durationMs = 65) {
        if (this.isHitStopActive || this.scene.isPaused) return;

        this.isHitStopActive = true;
        this.scene.physics.world.pause();

        if (this.hitStopTimeoutId) {
            clearTimeout(this.hitStopTimeoutId);
        }

        this.hitStopTimeoutId = setTimeout(() => {
            this.isHitStopActive = false;
            this.hitStopTimeoutId = null;

            if (this.scene && this.scene.physics && !this.scene.isPaused) {
                this.scene.physics.world.resume();
            }
        }, durationMs);
    }
}