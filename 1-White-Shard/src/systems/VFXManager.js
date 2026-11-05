// src/systems/VFXManager.js
import { GAME_HEIGHT } from '../constants.js';

export class VFXManager {
    constructor(scene) {
        this.scene = scene;
        this.ambientParticles = [];
        this.fogLayers = [];
        this.isHitStopActive = false;
        this.hitStopTimeoutId = null;
    }

    spawnRoomAmbientParticles(roomWidth = 1280) {
        this.clearAmbientParticles();

        // Niebla abisal flotante a ras de suelo
        for (let f = 0; f < 8; f++) {
            const fogX = Phaser.Math.Between(80, roomWidth - 80);
            const fogY = GAME_HEIGHT - Phaser.Math.Between(18, 65);
            const fog = this.scene.add.ellipse(
                fogX,
                fogY,
                Phaser.Math.Between(180, 320),
                Phaser.Math.Between(28, 52),
                f % 2 === 0 ? 0x1e112a : 0x0f172a,
                0.32
            );
            fog.setDepth(-4);
            fog.vx = Phaser.Math.FloatBetween(-14, 14);
            fog.roomWidth = roomWidth;
            this.fogLayers.push(fog);
        }

        // Brasas de Halloween (#ff6b00), esporas carmesí (#e11d48) y fuegos fatuos (#22d3ee)
        const count = 30;
        const palette = [0xff6b00, 0xe11d48, 0x22d3ee, 0xa855f7];

        for (let i = 0; i < count; i++) {
            const x = Phaser.Math.Between(20, roomWidth - 20);
            const y = Phaser.Math.Between(20, GAME_HEIGHT - 40);
            const size = Phaser.Math.Between(3, 7);
            const color = palette[i % palette.length];

            const particle = this.scene.add.rectangle(x, y, size, size, color, 0.65);
            particle.setRotation(Math.PI / 4);
            particle.setDepth(-5);

            particle.vx = Phaser.Math.FloatBetween(-12, 12);
            particle.vy = Phaser.Math.FloatBetween(-22, -7);
            particle.roomWidth = roomWidth;

            this.ambientParticles.push(particle);
        }
    }

    update(time, delta) {
        const dt = delta / 1000;

        for (const fog of this.fogLayers) {
            if (!fog || !fog.active) continue;
            fog.x += fog.vx * dt;
            if (fog.x < -120) fog.x = fog.roomWidth + 120;
            if (fog.x > fog.roomWidth + 120) fog.x = -120;
        }

        for (const p of this.ambientParticles) {
            if (!p || !p.active) continue;

            p.x += p.vx * dt + Math.sin(time * 0.003 + p.y) * 0.15;
            p.y += p.vy * dt;
            p.rotation += 0.5 * dt;

            if (p.y < -12) {
                p.y = GAME_HEIGHT + 10;
                p.x = Phaser.Math.Between(20, p.roomWidth - 20);
            }
            if (p.x < 0) p.x = p.roomWidth;
            if (p.x > p.roomWidth) p.x = 0;
        }
    }

    clearAmbientParticles() {
        for (const fog of this.fogLayers) {
            if (fog) fog.destroy();
        }
        this.fogLayers = [];

        for (const p of this.ambientParticles) {
            if (p) p.destroy();
        }
        this.ambientParticles = [];
    }

    spawnDashGhost(x, y, flipX) {
        const ghost = this.scene.add.image(x, y, 'player_astral_hunter');
        ghost.setFlipX(flipX);
        ghost.setTint(0x22d3ee);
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
                i % 2 === 0 ? 0x11071a : 0xff6b00,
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

    triggerParryEffect(x, y) {
        if (this.scene.cameras && this.scene.cameras.main) {
            this.scene.cameras.main.shake(120, 0.008);
        }

        const ring = this.scene.add.circle(x, y, 14);
        ring.setStrokeStyle(4, 0x22d3ee, 1);
        ring.setDepth(50);

        const pumpkinStar = this.scene.add.rectangle(x, y, 20, 20);
        pumpkinStar.setStrokeStyle(3, 0xff7b00, 1);
        pumpkinStar.setRotation(Math.PI / 4);
        pumpkinStar.setDepth(51);

        this.scene.tweens.add({
            targets: ring,
            scaleX: 3.8,
            scaleY: 3.8,
            alpha: 0,
            duration: 270,
            onComplete: () => ring.destroy()
        });

        this.scene.tweens.add({
            targets: pumpkinStar,
            scaleX: 2.4,
            scaleY: 2.4,
            rotation: Math.PI,
            alpha: 0,
            duration: 230,
            onComplete: () => pumpkinStar.destroy()
        });

        for (let i = 0; i < 8; i++) {
            const angle = (Math.PI * 2 * i) / 8;
            const shard = this.scene.add.rectangle(
                x,
                y,
                6,
                6,
                i % 2 === 0 ? 0x22d3ee : 0xff7b00
            );
            shard.setRotation(angle);
            shard.setDepth(50);

            this.scene.tweens.add({
                targets: shard,
                x: x + Math.cos(angle) * 48,
                y: y + Math.sin(angle) * 48,
                alpha: 0,
                scaleX: 0.2,
                scaleY: 0.2,
                duration: 240,
                onComplete: () => shard.destroy()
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