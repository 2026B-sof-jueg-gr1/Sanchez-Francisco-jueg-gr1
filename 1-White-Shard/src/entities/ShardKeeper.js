// src/entities/ShardKeeper.js
import {
    GRAVITY,
    BOSS_HP,
    BOSS_TELL_MS,
    BOSS_ACTIVE_MS,
    BOSS_RECOVERY_MS,
    BOSS_STAGGER_MS,
    TENTACLE_TELL_MS,
    TENTACLE_ACTIVE_MS
} from '../constants.js';
import { ENEMY_STATES } from './Sentry.js';

export class ShardKeeper extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y, minX = 90, maxX = 990, onDefeatedCallback = null) {
        ShardKeeper.generateTextures(scene);
        super(scene, x, y, 'shard_keeper_dredge_boss');

        this.scene = scene;
        this.onDefeatedCallback = onDefeatedCallback;
        this.scene.add.existing(this);
        this.scene.physics.add.existing(this);

        this.setCollideWorldBounds(true);
        this.body.setGravityY(GRAVITY);
        this.body.setSize(44, 70);
        this.body.setOffset(12, 8);
        this.setDepth(19);

        this.minX = minX;
        this.maxX = maxX;
        this.baseMoveSpeed = 135;
        this.moveSpeed = this.baseMoveSpeed;
        this.attackTriggerRangeX = 128;

        this.maxHp = BOSS_HP;
        this.hp = BOSS_HP;
        this.isPhase2 = false;
        this.state = ENEMY_STATES.PATROL;
        this.facing = -1;
        this.setFlipX(true);

        this.contactDamageEnabled = true;
        this.isCurrentAttackParryable = true;
        this.currentAttackType = 'slash'; // 'slash' | 'shockwave'
        this.currentAttackResolved = false;

        this.stateEndTime = 0;
        this.nextAttackAllowedTime = 0;
        this.nextBlinkAllowedTime = 2400;
        this.nextTentacleAllowedTime = 1800;
        this.hitFlashUntil = 0;

        // Lista de erupciones de tentáculos abisales y ondas de choque activas
        this.activeHazards = [];

        this.attackHitboxWidth = 88;
        this.attackHitboxHeight = 52;
        this.attackHitbox = this.scene.add.zone(x, y, this.attackHitboxWidth, this.attackHitboxHeight);
        this.scene.physics.add.existing(this.attackHitbox, false);
        this.attackHitbox.body.setAllowGravity(false);
        this.attackHitbox.body.enable = false;

        this.fxGfx = this.scene.add.graphics();
        this.fxGfx.setDepth(24);
    }

    static generateTextures(scene) {
        if (scene.textures.exists('shard_keeper_dredge_boss')) return;

        const gfx = scene.make.graphics({ x: 0, y: 0, add: false });

        // Silueta orgánica colosal estilo Dredge (68x80)
        gfx.fillStyle(0x11071a, 1);
        gfx.fillEllipse(34, 44, 50, 66);

        // Corona de cuernos óseos y espinas dorsales
        gfx.fillStyle(0x3b1331, 1);
        gfx.fillTriangle(14, 18, 8, 0, 26, 14);
        gfx.fillTriangle(28, 12, 36, 0, 44, 14);
        gfx.fillTriangle(42, 16, 56, 2, 52, 22);
        gfx.fillTriangle(6, 36, 0, 24, 14, 30);

        // Costillas externas pálidas y fauces verticales en el torso
        gfx.lineStyle(2, 0x94a3b8, 0.8);
        gfx.strokeRect(20, 34, 28, 28);

        gfx.fillStyle(0x060309, 1);
        gfx.fillRect(28, 34, 18, 26);

        // Colmillos asimétricos en las fauces del torso
        gfx.fillStyle(0xe2e8f0, 1);
        for (let i = 0; i < 4; i++) {
            gfx.fillTriangle(28, 36 + i * 6, 35, 39 + i * 6, 28, 42 + i * 6);
            gfx.fillTriangle(46, 36 + i * 6, 39, 39 + i * 6, 46, 42 + i * 6);
        }

        // Racimo de ojos abisales (Naranja Halloween, Carmesí y Amarillo enfermizo)
        const eyes = [
            { x: 42, y: 20, r: 5.5, c: 0xff6b00 },
            { x: 30, y: 18, r: 4, c: 0xe11d48 },
            { x: 48, y: 28, r: 3.5, c: 0xfacc15 },
            { x: 24, y: 26, r: 3, c: 0xff6b00 },
            { x: 36, y: 27, r: 3, c: 0x22d3ee }
        ];

        eyes.forEach((e) => {
            gfx.fillStyle(e.c, 1);
            gfx.fillCircle(e.x, e.y, e.r);
            gfx.fillStyle(0x090a0f, 1);
            gfx.fillRect(e.x - 1, e.y - e.r + 1, 2, e.r * 2 - 2);
        });

        gfx.generateTexture('shard_keeper_dredge_boss', 68, 80);
        gfx.destroy();
    }

    update(time, player) {
        if (!this.active || this.state === ENEMY_STATES.DEFEATED) {
            return;
        }

        // Activar Fase 2 (Luna de Sangre) al 50% de vida o menos (<= 4 HP)
        if (this.hp <= Math.ceil(this.maxHp / 2) && !this.isPhase2) {
            this.isPhase2 = true;
            this.moveSpeed = 185;
            if (this.scene.showNotification) {
                this.scene.showNotification('¡FASE 2: FURIA DE LA LUNA DE SANGRE!');
            }
            if (this.scene.cameras && this.scene.cameras.main) {
                this.scene.cameras.main.shake(260, 0.012);
            }
        }

        if (time < this.hitFlashUntil) {
            this.setTintFill(0xf0f6fc);
        } else if (this.state === ENEMY_STATES.STAGGERED) {
            const flicker = Math.floor(time / 65) % 2 === 0;
            if (flicker) {
                this.setTint(0x22d3ee);
            } else {
                this.clearTint();
            }
        } else if (this.isPhase2) {
            this.setTint(0xff8fa3);
        } else {
            this.clearTint();
        }

        switch (this.state) {
            case ENEMY_STATES.PATROL:
                this.updateArenaMovement(time, player);
                break;

            case ENEMY_STATES.TELL:
                this.setVelocityX(0);
                if (time >= this.stateEndTime) {
                    this.enterActiveState(time);
                }
                break;

            case ENEMY_STATES.ACTIVE:
                if (time >= this.stateEndTime) {
                    this.enterRecoveryState(time);
                }
                break;

            case ENEMY_STATES.RECOVERY:
                this.setVelocityX(0);
                if (time >= this.stateEndTime) {
                    this.enterPatrolState(time);
                }
                break;

            case ENEMY_STATES.STAGGERED:
                this.setVelocityX(0);
                if (time >= this.stateEndTime) {
                    this.enterPatrolState(time);
                }
                break;
        }

        this.updateAbysalHazards(time);
        this.syncHitbox();
        this.drawBossVisuals(time);
    }

    updateArenaMovement(time, player) {
        if (!player || player.state === 'dead') {
            this.setVelocityX(0);
            return;
        }

        const deltaX = player.x - this.x;
        const absDistX = Math.abs(deltaX);

        this.facing = deltaX >= 0 ? 1 : -1;
        this.setFlipX(this.facing < 0);

        // 1. Sorpresa A: Teletransporte del Vacío (Blink) detrás del jugador
        if (
            time >= this.nextBlinkAllowedTime &&
            absDistX > 150 &&
            Math.random() < (this.isPhase2 ? 0.045 : 0.025)
        ) {
            this.performVoidBlink(time, player);
            return;
        }

        // 2. Sorpresa B: Erupción de Tentáculos Abisales bajo los pies del jugador
        if (time >= this.nextTentacleAllowedTime && absDistX > 95) {
            this.spawnTentacleEruption(time, player.x);
            if (this.isPhase2) {
                this.spawnTentacleEruption(time, player.x + player.facing * 85);
            }
            this.nextTentacleAllowedTime = time + (this.isPhase2 ? 2300 : 3400);
        }

        if (absDistX <= this.attackTriggerRangeX && time >= this.nextAttackAllowedTime) {
            const useUnblockableShockwave = this.isPhase2 && Math.random() < 0.42;
            this.enterTellState(time, useUnblockableShockwave ? 'shockwave' : 'slash');
            return;
        }

        if (
            this.isPhase2 &&
            absDistX > 160 &&
            absDistX < 380 &&
            time >= this.nextAttackAllowedTime &&
            Math.random() < 0.03
        ) {
            this.enterTellState(time, 'shockwave');
            return;
        }

        if (absDistX > 72) {
            const targetVel = this.facing * this.moveSpeed;
            if (
                (this.facing < 0 && this.x > this.minX) ||
                (this.facing > 0 && this.x < this.maxX)
            ) {
                this.setVelocityX(targetVel);
            } else {
                this.setVelocityX(0);
            }
        } else {
            this.setVelocityX(0);
        }
    }

    performVoidBlink(time, player) {
        this.nextBlinkAllowedTime = time + (this.isPhase2 ? 3200 : 4800);

        if (this.scene.vfxManager) {
            this.scene.vfxManager.spawnBlinkSmoke(this.x, this.y);
        }
        if (this.scene.soundManager) {
            this.scene.soundManager.playTeleport();
        }

        const behindOffset = -player.facing * 78;
        const targetX = Phaser.Math.Clamp(player.x + behindOffset, this.minX + 20, this.maxX - 20);

        this.setPosition(targetX, this.y);
        this.facing = player.x >= this.x ? 1 : -1;
        this.setFlipX(this.facing < 0);

        if (this.scene.vfxManager) {
            this.scene.vfxManager.spawnBlinkSmoke(this.x, this.y);
        }

        this.enterTellState(time, 'slash', true);
    }

    spawnTentacleEruption(time, targetX) {
        const clampedX = Phaser.Math.Clamp(targetX, this.minX + 20, this.maxX - 20);
        const groundY = 500;

        const zone = this.scene.add.zone(clampedX, groundY - 36, 36, 76);
        this.scene.physics.add.existing(zone, false);
        zone.body.setAllowGravity(false);
        zone.body.enable = false;

        this.activeHazards.push({
            type: 'tentacle',
            x: clampedX,
            y: groundY,
            state: 'tell',
            tellStartTime: time,
            activeStartTime: time + TENTACLE_TELL_MS,
            endTime: time + TENTACLE_TELL_MS + TENTACLE_ACTIVE_MS,
            hitbox: zone,
            isParryable: false,
            resolved: false
        });

        if (this.scene.soundManager) {
            this.scene.soundManager.playEnemyTell();
        }
    }

    spawnGroundShockwave(time) {
        const startX = this.x + this.facing * 32;
        const groundY = 486;

        const zone = this.scene.add.zone(startX, groundY, 44, 28);
        this.scene.physics.add.existing(zone, false);
        zone.body.setAllowGravity(false);
        zone.body.setVelocityX(this.facing * 430);
        zone.body.enable = true;

        this.activeHazards.push({
            type: 'shockwave',
            x: startX,
            y: groundY,
            dir: this.facing,
            state: 'active',
            endTime: time + 1400,
            hitbox: zone,
            isParryable: false,
            resolved: false
        });

        if (this.scene.soundManager) {
            this.scene.soundManager.playTentacleEruption();
        }
        if (this.scene.cameras && this.scene.cameras.main) {
            this.scene.cameras.main.shake(130, 0.008);
        }
    }

    updateAbysalHazards(time) {
        for (let i = this.activeHazards.length - 1; i >= 0; i--) {
            const hz = this.activeHazards[i];
            if (time >= hz.endTime) {
                if (hz.hitbox) hz.hitbox.destroy();
                this.activeHazards.splice(i, 1);
                continue;
            }

            if (hz.type === 'tentacle' && hz.state === 'tell' && time >= hz.activeStartTime) {
                hz.state = 'active';
                hz.hitbox.body.enable = true;
                if (this.scene.soundManager) {
                    this.scene.soundManager.playTentacleEruption();
                }
                if (this.scene.cameras && this.scene.cameras.main) {
                    this.scene.cameras.main.shake(90, 0.006);
                }
            } else if (hz.type === 'shockwave' && hz.hitbox) {
                hz.x = hz.hitbox.x;
                hz.y = hz.hitbox.y;
                if (hz.x < this.minX - 40 || hz.x > this.maxX + 40) {
                    hz.hitbox.destroy();
                    this.activeHazards.splice(i, 1);
                }
            }
        }
    }

    enterTellState(time, attackType = 'slash', fromBlink = false) {
        this.state = ENEMY_STATES.TELL;
        this.currentAttackType = attackType;
        this.isCurrentAttackParryable = attackType === 'slash';

        const baseTell = this.isPhase2 ? Math.round(BOSS_TELL_MS * 0.82) : BOSS_TELL_MS;
        this.currentTellDuration = fromBlink ? Math.round(baseTell * 0.85) : baseTell;
        this.stateEndTime = time + this.currentTellDuration;

        this.setVelocityX(0);
        this.attackHitbox.body.enable = false;
        this.currentAttackResolved = false;

        if (this.scene.soundManager) {
            this.scene.soundManager.playEnemyTell();
        }
    }

    enterActiveState(time) {
        this.state = ENEMY_STATES.ACTIVE;
        this.stateEndTime = time + BOSS_ACTIVE_MS;
        this.currentAttackResolved = false;

        if (this.currentAttackType === 'shockwave') {
            this.isCurrentAttackParryable = false;
            this.setVelocityX(-this.facing * 50);
            this.attackHitbox.body.enable = false;
            this.spawnGroundShockwave(time);
        } else {
            this.isCurrentAttackParryable = true;
            this.setVelocityX(this.facing * (this.isPhase2 ? 220 : 155));
            this.attackHitbox.body.enable = true;
            this.syncHitbox();
        }
    }

    enterRecoveryState(time) {
        this.state = ENEMY_STATES.RECOVERY;
        const recMs = this.isPhase2 ? Math.round(BOSS_RECOVERY_MS * 0.65) : BOSS_RECOVERY_MS;
        this.stateEndTime = time + recMs;
        this.setVelocityX(0);
        this.attackHitbox.body.enable = false;
    }

    enterPatrolState(time) {
        this.state = ENEMY_STATES.PATROL;
        this.attackHitbox.body.enable = false;
        this.nextAttackAllowedTime = time + (this.isPhase2 ? 240 : 380);
    }

    takeDamage(amount, attackerFacing, time) {
        if (this.state === ENEMY_STATES.DEFEATED) return;

        this.hp = Math.max(0, this.hp - amount);
        this.hitFlashUntil = time + 110;

        if (this.hp <= 0) {
            this.enterDefeatedState();
        }
    }

    onParried(damage, time) {
        if (this.state === ENEMY_STATES.DEFEATED) return;

        this.attackHitbox.body.enable = false;
        this.currentAttackResolved = true;

        this.hp = Math.max(0, this.hp - damage);
        this.hitFlashUntil = time + 130;

        if (this.hp <= 0) {
            this.enterDefeatedState();
            return;
        }

        this.state = ENEMY_STATES.STAGGERED;
        this.stateEndTime = time + BOSS_STAGGER_MS;
        this.setVelocityX(-this.facing * 60);
    }

    enterDefeatedState() {
        this.state = ENEMY_STATES.DEFEATED;
        this.contactDamageEnabled = false;
        this.attackHitbox.body.enable = false;
        this.body.enable = false;

        for (const hz of this.activeHazards) {
            if (hz.hitbox) hz.hitbox.destroy();
        }
        this.activeHazards = [];
        this.fxGfx.clear();

        if (this.scene.cameras && this.scene.cameras.main) {
            this.scene.cameras.main.shake(380, 0.015);
        }

        for (let i = 0; i < 16; i++) {
            const shard = this.scene.add.circle(
                this.x + Phaser.Math.Between(-24, 24),
                this.y + Phaser.Math.Between(-30, 30),
                Phaser.Math.Between(5, 10),
                i % 2 === 0 ? 0xff6b00 : 0x22d3ee
            );

            this.scene.tweens.add({
                targets: shard,
                x: shard.x + Phaser.Math.Between(-100, 100),
                y: shard.y + Phaser.Math.Between(-100, 45),
                alpha: 0,
                scaleX: 0.1,
                scaleY: 0.1,
                duration: 580,
                onComplete: () => shard.destroy()
            });
        }

        this.scene.tweens.add({
            targets: this,
            alpha: 0,
            scaleX: 1.5,
            scaleY: 0.1,
            duration: 380,
            onComplete: () => {
                this.setVisible(false);
                this.setActive(false);
            }
        });

        if (typeof this.onDefeatedCallback === 'function') {
            this.onDefeatedCallback();
        }
    }

    syncHitbox() {
        const offsetX = this.facing * (20 + this.attackHitboxWidth / 2);
        this.attackHitbox.setPosition(this.x + offsetX, this.y + 2);
        this.attackHitbox.body.updateFromGameObject();
    }

    drawBossVisuals(time) {
        this.fxGfx.clear();

        for (const hz of this.activeHazards) {
            if (hz.type === 'tentacle') {
                if (hz.state === 'tell') {
                    const pulse = Math.sin(time * 0.03) * 4;
                    this.fxGfx.fillStyle(0xff6b00, 0.35);
                    this.fxGfx.fillRect(hz.x - 18, hz.y - 6, 36, 8);
                    this.fxGfx.lineStyle(2, 0xe11d48, 0.9);
                    this.fxGfx.lineBetween(hz.x - 14, hz.y, hz.x, hz.y - 26 - pulse);
                    this.fxGfx.lineBetween(hz.x + 14, hz.y, hz.x, hz.y - 26 - pulse);
                } else if (hz.state === 'active') {
                    this.fxGfx.fillStyle(0x2e1035, 0.98);
                    this.fxGfx.fillTriangle(hz.x - 18, hz.y, hz.x, hz.y - 78, hz.x + 18, hz.y);
                    this.fxGfx.lineStyle(3, 0xe11d48, 1);
                    this.fxGfx.strokeTriangle(hz.x - 16, hz.y, hz.x, hz.y - 76, hz.x + 16, hz.y);
                    this.fxGfx.fillStyle(0xff6b00, 1);
                    this.fxGfx.fillCircle(hz.x, hz.y - 28, 4);
                    this.fxGfx.fillCircle(hz.x, hz.y - 48, 3);
                }
            } else if (hz.type === 'shockwave') {
                this.fxGfx.fillStyle(0xa855f7, 0.88);
                this.fxGfx.fillTriangle(
                    hz.x - hz.dir * 22,
                    hz.y + 14,
                    hz.x + hz.dir * 22,
                    hz.y + 14,
                    hz.x + hz.dir * 10,
                    hz.y - 20
                );
                this.fxGfx.lineStyle(3, 0xe11d48, 1);
                this.fxGfx.strokeTriangle(
                    hz.x - hz.dir * 22,
                    hz.y + 14,
                    hz.x + hz.dir * 22,
                    hz.y + 14,
                    hz.x + hz.dir * 10,
                    hz.y - 20
                );
            }
        }

        const haloPulse = (this.isPhase2 ? 32 : 24) + Math.sin(time * 0.008) * 5;
        this.fxGfx.lineStyle(this.isPhase2 ? 3 : 2, this.isPhase2 ? 0xa855f7 : 0xe11d48, 0.7);
        this.fxGfx.strokeCircle(this.x, this.y - 16, haloPulse);

        for (let t = 0; t < 6; t++) {
            const side = t < 3 ? -1 : 1;
            const idx = t % 3;
            const startX = this.x + side * 14;
            const startY = this.y - 8 + idx * 14;
            const waveX = Math.sin(time * 0.007 + t * 1.1) * 16;
            const waveY = Math.cos(time * 0.009 + t * 1.5) * 10;

            this.fxGfx.lineStyle(5 - idx, t % 2 === 0 ? 0x2e1035 : 0x581c4f, 0.92);
            this.fxGfx.beginPath();
            this.fxGfx.moveTo(startX, startY);
            this.fxGfx.lineTo(startX + side * 18 + waveX * 0.5, startY + 6 + waveY * 0.5);
            this.fxGfx.lineTo(startX + side * 30 + waveX, startY - 4 + waveY);
            this.fxGfx.strokePath();
        }

        const totalWidth = 8 * 12;
        const startBarX = this.x - totalWidth / 2;
        const barY = this.y - 52;

        for (let i = 0; i < this.maxHp; i++) {
            const active = i < this.hp;
            this.fxGfx.fillStyle(active ? 0xff6b00 : 0x161b22, 1);
            this.fxGfx.fillRect(startBarX + i * 12, barY, 9, 7);
            this.fxGfx.lineStyle(1, active ? 0xe11d48 : 0x484f58, 1);
            this.fxGfx.strokeRect(startBarX + i * 12, barY, 9, 7);
        }

        const reach = this.attackHitboxWidth;
        const startX = this.x + this.facing * 20;
        const endX = startX + this.facing * reach;

        if (this.state === ENEMY_STATES.TELL) {
            const tellDur = this.currentTellDuration || BOSS_TELL_MS;
            const progress = Phaser.Math.Clamp(
                1 - (this.stateEndTime - time) / tellDur,
                0,
                1
            );

            if (this.currentAttackType === 'shockwave') {
                this.fxGfx.fillStyle(0xa855f7, 0.25 + progress * 0.35);
                this.fxGfx.fillRect(this.x - 45, this.y + 12, 90, 26);
                this.fxGfx.lineStyle(3, 0xe11d48, 1);
                this.fxGfx.strokeCircle(this.x, this.y, 34 * (1 - progress * 0.4));
            } else {
                this.fxGfx.fillStyle(0xff6b00, 0.18 + progress * 0.28);
                this.fxGfx.fillRect(
                    Math.min(startX, endX),
                    this.y - 24,
                    Math.abs(endX - startX),
                    48
                );

                this.fxGfx.lineStyle(4, 0xff6b00, 1);
                this.fxGfx.beginPath();
                this.fxGfx.moveTo(startX, this.y + 2);
                this.fxGfx.lineTo(startX + this.facing * (reach * progress), this.y + 2);
                this.fxGfx.strokePath();

                this.fxGfx.fillStyle(0xfacc15, 1);
                this.fxGfx.fillCircle(startX, this.y + 2, 7);
                this.fxGfx.fillStyle(0x090a0f, 1);
                this.fxGfx.fillRect(startX - 1, this.y - 4, 2, 12);
            }
        } else if (this.state === ENEMY_STATES.ACTIVE && this.currentAttackType === 'slash') {
            this.fxGfx.fillStyle(0xe11d48, 0.65);
            this.fxGfx.fillRect(
                Math.min(startX, endX),
                this.y - 24,
                Math.abs(endX - startX),
                48
            );

            this.fxGfx.lineStyle(5, 0xff6b00, 1);
            this.fxGfx.beginPath();
            this.fxGfx.moveTo(startX, this.y - 16);
            this.fxGfx.lineTo(endX, this.y + 2);
            this.fxGfx.lineTo(startX, this.y + 18);
            this.fxGfx.strokePath();

            this.fxGfx.lineStyle(3, 0xf0f6fc, 1);
            this.fxGfx.lineBetween(startX, this.y + 2, endX, this.y + 2);
        } else if (this.state === ENEMY_STATES.STAGGERED) {
            this.fxGfx.lineStyle(3, 0x22d3ee, 1);
            this.fxGfx.strokeCircle(this.x, this.y, 38);
        }
    }

    cleanup() {
        for (const hz of this.activeHazards) {
            if (hz.hitbox) hz.hitbox.destroy();
        }
        this.activeHazards = [];
        if (this.attackHitbox) {
            this.attackHitbox.destroy();
        }
        if (this.fxGfx) {
            this.fxGfx.destroy();
        }
        this.destroy();
    }
}