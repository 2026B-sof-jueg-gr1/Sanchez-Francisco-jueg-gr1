// src/entities/Sentry.js
import {
    GRAVITY,
    SENTRY_HP,
    SENTRY_TELL_MS,
    SENTRY_ACTIVE_MS,
    SENTRY_RECOVERY_MS,
    SENTRY_STAGGER_MS
} from '../constants.js';

export const ENEMY_STATES = {
    PATROL: 'patrol',
    FEINT: 'feint',
    TELL: 'tell',
    ACTIVE: 'active',
    RECOVERY: 'recovery',
    STAGGERED: 'staggered',
    DEFEATED: 'defeated'
};

export class Sentry extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y, minX = x - 160, maxX = x + 160) {
        Sentry.generateTextures(scene);
        super(scene, x, y, 'sentry_dredge_aberration');

        this.scene = scene;
        this.scene.add.existing(this);
        this.scene.physics.add.existing(this);

        // Configuración física Arcade
        this.setCollideWorldBounds(true);
        this.body.setGravityY(GRAVITY);
        this.body.setSize(30, 44);
        this.body.setOffset(7, 4);
        this.setDepth(18);

        this.minX = minX;
        this.maxX = maxX;
        this.basePatrolSpeed = 88;
        this.patrolSpeed = this.basePatrolSpeed;
        this.detectionRangeX = 112;
        this.detectionRangeY = 68;

        this.maxHp = SENTRY_HP;
        this.hp = SENTRY_HP;
        this.isEnraged = false;
        this.state = ENEMY_STATES.PATROL;
        this.facing = -1;
        this.setFlipX(true);

        this.contactDamageEnabled = true;
        this.isCurrentAttackParryable = true;
        this.currentAttackResolved = false;

        this.stateEndTime = 0;
        this.nextAttackAllowedTime = 0;
        this.hitFlashUntil = 0;

        this.attackHitboxWidth = 58;
        this.attackHitboxHeight = 36;
        this.attackHitbox = this.scene.add.zone(x, y, this.attackHitboxWidth, this.attackHitboxHeight);
        this.scene.physics.add.existing(this.attackHitbox, false);
        this.attackHitbox.body.setAllowGravity(false);
        this.attackHitbox.body.enable = false;

        this.fxGfx = this.scene.add.graphics();
        this.fxGfx.setDepth(24);
    }

    static generateTextures(scene) {
        if (scene.textures.exists('sentry_dredge_aberration')) return;

        const gfx = scene.make.graphics({ x: 0, y: 0, add: false });

        // Caparazón orgánico retorcido estilo Dredge (44x48)
        gfx.fillStyle(0x12091c, 1);
        gfx.fillEllipse(22, 26, 34, 38);

        // Espinas dorsales retorcidas
        gfx.fillStyle(0x3b1331, 1);
        gfx.fillTriangle(8, 14, 14, 0, 20, 12);
        gfx.fillTriangle(18, 10, 26, 2, 30, 14);
        gfx.fillTriangle(4, 24, 0, 14, 12, 20);

        // Fauces dentadas abisales en el frente derecho
        gfx.fillStyle(0x07040a, 1);
        gfx.fillRect(22, 24, 16, 12);
        gfx.fillStyle(0xe2e8f0, 1);
        for (let t = 0; t < 3; t++) {
            gfx.fillTriangle(23 + t * 5, 24, 25 + t * 5, 29, 27 + t * 5, 24);
            gfx.fillTriangle(23 + t * 5, 36, 25 + t * 5, 31, 27 + t * 5, 36);
        }

        // Múltiples ojos asimétricos brillantes (Naranja Halloween, Carmesí y Amarillo enfermizo)
        gfx.fillStyle(0xff6b00, 1);
        gfx.fillCircle(28, 16, 4.5);
        gfx.fillStyle(0x090a0f, 1);
        gfx.fillRect(28, 13, 1.5, 6);

        gfx.fillStyle(0xe11d48, 1);
        gfx.fillCircle(20, 13, 3);
        gfx.fillCircle(34, 20, 2.5);

        gfx.fillStyle(0xfacc15, 1);
        gfx.fillCircle(23, 20, 2);

        gfx.generateTexture('sentry_dredge_aberration', 44, 48);
        gfx.destroy();
    }

    update(time, player) {
        if (!this.active || this.state === ENEMY_STATES.DEFEATED) {
            return;
        }

        // Frenesí de Aberración cuando le queda 1 HP
        if (this.hp === 1 && !this.isEnraged) {
            this.isEnraged = true;
            this.patrolSpeed = Math.round(this.basePatrolSpeed * 1.45);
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
        } else if (this.isEnraged) {
            this.setTint(0xff9ebb);
        } else {
            this.clearTint();
        }

        switch (this.state) {
            case ENEMY_STATES.PATROL:
                this.updatePatrolState(time, player);
                break;

            case ENEMY_STATES.FEINT:
                if (time >= this.stateEndTime) {
                    this.enterTellState(time, true);
                }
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

        this.syncHitbox();
        this.drawTelegraphAndHUD(time);
    }

    updatePatrolState(time, player) {
        if (this.x <= this.minX) {
            this.facing = 1;
        } else if (this.x >= this.maxX) {
            this.facing = -1;
        }

        this.setFlipX(this.facing < 0);
        this.setVelocityX(this.facing * this.patrolSpeed);

        if (player && player.state !== 'dead' && time >= this.nextAttackAllowedTime) {
            const distX = Math.abs(player.x - this.x);
            const distY = Math.abs(player.y - this.y);

            if (distX <= this.detectionRangeX && distY <= this.detectionRangeY) {
                this.facing = player.x >= this.x ? 1 : -1;
                this.setFlipX(this.facing < 0);

                // Si está en Frenesí de Aberración (1 HP), realiza una finta rápida hacia atrás antes de embestir
                if (this.isEnraged) {
                    this.enterFeintState(time);
                } else {
                    this.enterTellState(time, false);
                }
            }
        }
    }

    enterFeintState(time) {
        this.state = ENEMY_STATES.FEINT;
        this.stateEndTime = time + 135;
        this.setVelocity(-this.facing * 230, -140);
        this.attackHitbox.body.enable = false;
    }

    enterTellState(time, fromFeint = false) {
        this.state = ENEMY_STATES.TELL;
        const tellDuration = fromFeint ? Math.round(SENTRY_TELL_MS * 0.68) : SENTRY_TELL_MS;
        this.stateEndTime = time + tellDuration;
        this.currentTellDuration = tellDuration;
        this.setVelocityX(0);
        this.attackHitbox.body.enable = false;
        this.currentAttackResolved = false;

        if (this.scene.soundManager) {
            this.scene.soundManager.playEnemyTell();
        }
    }

    enterActiveState(time) {
        this.state = ENEMY_STATES.ACTIVE;
        this.stateEndTime = time + SENTRY_ACTIVE_MS;
        this.currentAttackResolved = false;
        this.isCurrentAttackParryable = true;
        this.setVelocityX(this.facing * (this.isEnraged ? 270 : 120));
        this.attackHitbox.body.enable = true;
        this.syncHitbox();
    }

    enterRecoveryState(time) {
        this.state = ENEMY_STATES.RECOVERY;
        this.stateEndTime = time + (this.isEnraged ? Math.round(SENTRY_RECOVERY_MS * 0.72) : SENTRY_RECOVERY_MS);
        this.setVelocityX(0);
        this.attackHitbox.body.enable = false;
    }

    enterPatrolState(time) {
        this.state = ENEMY_STATES.PATROL;
        this.attackHitbox.body.enable = false;
        this.nextAttackAllowedTime = time + (this.isEnraged ? 210 : 350);
    }

    enterTellState(time) {
        this.state = ENEMY_STATES.TELL;
        this.stateEndTime = time + SENTRY_TELL_MS;
        this.setVelocityX(0);
        this.attackHitbox.body.enable = false;
        this.currentAttackResolved = false;

        if (this.scene.soundManager) {
            this.scene.soundManager.playEnemyTell();
        }
    }

    enterActiveState(time) {
        this.state = ENEMY_STATES.ACTIVE;
        this.stateEndTime = time + SENTRY_ACTIVE_MS;
        this.currentAttackResolved = false;
        this.isCurrentAttackParryable = true;
        this.attackHitbox.body.enable = true;
        this.syncHitbox();
    }

    enterRecoveryState(time) {
        this.state = ENEMY_STATES.RECOVERY;
        this.stateEndTime = time + SENTRY_RECOVERY_MS;
        this.attackHitbox.body.enable = false;
    }

    enterPatrolState(time) {
        this.state = ENEMY_STATES.PATROL;
        this.attackHitbox.body.enable = false;
        this.nextAttackAllowedTime = time + 350;
    }

    takeDamage(amount, attackerFacing, time) {
        if (this.state === ENEMY_STATES.DEFEATED) return;

        this.hp = Math.max(0, this.hp - amount);
        this.hitFlashUntil = time + 110;
        this.setVelocityX(attackerFacing * 90);

        if (this.hp <= 0) {
            this.enterDefeatedState();
        }
    }

    onParried(damage, time) {
        if (this.state === ENEMY_STATES.DEFEATED) return;

        this.attackHitbox.body.enable = false;
        this.currentAttackResolved = true;

        this.hp = Math.max(0, this.hp - damage);
        this.hitFlashUntil = time + 120;

        if (this.hp <= 0) {
            this.enterDefeatedState();
            return;
        }

        this.state = ENEMY_STATES.STAGGERED;
        this.stateEndTime = time + SENTRY_STAGGER_MS;
        this.setVelocityX(-this.facing * 70);
    }

    enterDefeatedState() {
        this.state = ENEMY_STATES.DEFEATED;
        this.contactDamageEnabled = false;
        this.attackHitbox.body.enable = false;
        this.body.enable = false;
        this.fxGfx.clear();

        for (let i = 0; i < 8; i++) {
            const shard = this.scene.add.circle(
                this.x + Phaser.Math.Between(-12, 12),
                this.y + Phaser.Math.Between(-16, 16),
                Phaser.Math.Between(4, 7),
                i % 2 === 0 ? 0xff6b00 : 0xe11d48
            );

            this.scene.tweens.add({
                targets: shard,
                x: shard.x + Phaser.Math.Between(-50, 50),
                y: shard.y + Phaser.Math.Between(-50, 25),
                alpha: 0,
                scaleX: 0.2,
                scaleY: 0.2,
                duration: 380,
                onComplete: () => shard.destroy()
            });
        }

        this.scene.tweens.add({
            targets: this,
            alpha: 0,
            scaleX: 1.3,
            scaleY: 0.2,
            duration: 240,
            onComplete: () => {
                this.setVisible(false);
                this.setActive(false);
            }
        });
    }

    syncHitbox() {
        const offsetX = this.facing * (14 + this.attackHitboxWidth / 2);
        this.attackHitbox.setPosition(this.x + offsetX, this.y);
        this.attackHitbox.body.updateFromGameObject();
    }

    drawTelegraphAndHUD(time) {
        this.fxGfx.clear();

        // Tentáculos oscuros animados (el doble de tentáculos y velocidad si está en Frenesí)
        const tentacleCount = this.isEnraged ? 7 : 4;
        const waveMult = this.isEnraged ? 1.65 : 1;

        for (let t = 0; t < tentacleCount; t++) {
            const baseX = this.x - this.facing * 8 + (t - tentacleCount / 2) * 5;
            const baseY = this.y + 6 + (t % 3) * 5;
            const wave1 = Math.sin(time * 0.009 * waveMult + t * 1.4) * (10 * waveMult);
            const wave2 = Math.cos(time * 0.011 * waveMult + t * 1.9) * (14 * waveMult);

            this.fxGfx.lineStyle(
                3.5 - (t % 3) * 0.5,
                this.isEnraged && t % 2 === 0 ? 0xe11d48 : 0x3b1331,
                0.92
            );
            this.fxGfx.beginPath();
            this.fxGfx.moveTo(baseX, baseY);
            this.fxGfx.lineTo(baseX - this.facing * 14 + wave1 * 0.5, baseY + 8);
            this.fxGfx.lineTo(baseX - this.facing * 24 + wave2, baseY - 6 + wave1);
            this.fxGfx.strokePath();
        }

        // Ojos extra mutados brotando cuando le queda 1 HP
        if (this.isEnraged) {
            const eyeOffsets = [
                { dx: -6, dy: -16, r: 3.5, c: 0xe11d48 },
                { dx: 4, dy: -20, r: 3, c: 0xfacc15 },
                { dx: -10, dy: -4, r: 3, c: 0xff6b00 }
            ];
            for (const eo of eyeOffsets) {
                this.fxGfx.fillStyle(eo.c, 1);
                this.fxGfx.fillCircle(this.x + eo.dx * this.facing, this.y + eo.dy, eo.r);
            }
        }

        // Indicador de HP sobre el Sentry (Ojos abisales brillantes)
        for (let i = 0; i < this.maxHp; i++) {
            const pipX = this.x - 9 + i * 18;
            const pipY = this.y - 34;
            this.fxGfx.fillStyle(i < this.hp ? 0xff6b00 : 0x161b22, 1);
            this.fxGfx.fillCircle(pipX, pipY, 5);
            if (i < this.hp) {
                this.fxGfx.fillStyle(0x090a0f, 1);
                this.fxGfx.fillRect(pipX - 1, pipY - 3, 2, 6);
            }
        }

        const reach = this.attackHitboxWidth;
        const startX = this.x + this.facing * 14;
        const endX = startX + this.facing * reach;

        if (this.state === ENEMY_STATES.TELL) {
            const duration = this.currentTellDuration || SENTRY_TELL_MS;
            const progress = Phaser.Math.Clamp(
                1 - (this.stateEndTime - time) / duration,
                0,
                1
            );

            // Aura de advertencia naranja/carmesí
            this.fxGfx.fillStyle(0xff6b00, 0.16 + progress * 0.25);
            this.fxGfx.fillRect(
                Math.min(startX, endX),
                this.y - 16,
                Math.abs(endX - startX),
                32
            );

            // Tentáculo de advertencia apuntando al jugador
            this.fxGfx.lineStyle(3, 0xff6b00, 0.95);
            this.fxGfx.beginPath();
            this.fxGfx.moveTo(startX, this.y);
            this.fxGfx.lineTo(startX + this.facing * (reach * progress), this.y);
            this.fxGfx.strokePath();

            // Destello de ojo abisal en las fauces
            this.fxGfx.fillStyle(0xfacc15, 0.95);
            this.fxGfx.fillCircle(startX, this.y - 4, 5);
        } else if (this.state === ENEMY_STATES.ACTIVE) {
            // Latigazo de tentáculos espinosos (180 ms)
            this.fxGfx.fillStyle(0xe11d48, 0.45);
            this.fxGfx.fillRect(
                Math.min(startX, endX),
                this.y - 18,
                Math.abs(endX - startX),
                36
            );

            this.fxGfx.lineStyle(4, 0xff6b00, 1);
            this.fxGfx.beginPath();
            this.fxGfx.moveTo(startX, this.y - 10);
            this.fxGfx.lineTo((startX + endX) / 2, this.y + 8);
            this.fxGfx.lineTo(endX, this.y - 2);
            this.fxGfx.strokePath();

            this.fxGfx.lineStyle(2, 0xf0f6fc, 1);
            this.fxGfx.lineBetween(startX, this.y, endX, this.y);
        } else if (this.state === ENEMY_STATES.STAGGERED) {
            // Sello cian de aturdimiento
            this.fxGfx.lineStyle(2, 0x22d3ee, 0.95);
            this.fxGfx.strokeCircle(this.x, this.y, 26);
        }
    }

    cleanup() {
        if (this.attackHitbox) {
            this.attackHitbox.destroy();
        }
        if (this.fxGfx) {
            this.fxGfx.destroy();
        }
        this.destroy();
    }
}