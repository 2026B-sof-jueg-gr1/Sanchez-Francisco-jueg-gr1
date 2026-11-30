// src/entities/Player.js
import {
    RUN_SPEED,
    GRAVITY,
    JUMP_VELOCITY,
    COYOTE_TIME,
    JUMP_BUFFER,
    DASH_SPEED,
    DASH_DURATION_MS,
    DASH_COOLDOWN_MS,
    PLAYER_MAX_HP,
    RIPOSTE_WINDOW_MS,
    INVULNERABILITY_MS,
    HURT_LOCK_MS,
    KNOCKBACK_X,
    KNOCKBACK_Y,
    SWORD_ACTIVE_MS,
    SWORD_COOLDOWN_MS,
    SWORD_RANGE_X,
    SWORD_RANGE_Y,
    SWORD_RIPOSTE_RANGE_X,
    SWORD_RIPOSTE_RANGE_Y,
    PARRY_ACTIVE_MS,
    PARRY_RECOVERY_MS,
    PARRY_ZONE_X,
    PARRY_ZONE_Y
} from '../constants.js';

export const PLAYER_STATES = {
    IDLE: 'idle',
    RUN: 'run',
    RISE: 'rise',
    FALL: 'fall',
    DASH: 'dash',
    ATTACK: 'attack',
    PARRY_ACTIVE: 'parryActive',
    PARRY_RECOVERY: 'parryRecovery',
    HURT: 'hurt',
    DEAD: 'dead'
};

export class Player extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y) {
        Player.generateTextures(scene);
        super(scene, x, y, 'player_koda');

        this.scene = scene;
        this.scene.add.existing(this);
        this.scene.physics.add.existing(this);

        // Configuración física Arcade
        this.setCollideWorldBounds(true);
        this.body.setGravityY(GRAVITY);
        this.body.setSize(24, 44);
        this.body.setOffset(6, 4);
        this.setDepth(20);

        // Estado autoritativo y dirección (1 = derecha, -1 = izquierda)
        this.state = PLAYER_STATES.IDLE;
        this.facing = 1;
        this.hp = PLAYER_MAX_HP;

        // Variables de control de salto, Coyote Time y Jump Buffer
        this.lastGroundedTime = -9999;
        this.lastJumpPressedTime = -9999;
        this.isJumping = false;
        this.jumpCutApplied = false;

        // Timers basados en marcas de tiempo (scene.time.now)
        this.attackEndTime = 0;
        this.nextAttackAllowedTime = 0;
        this.parryActiveEndTime = 0;
        this.parryRecoveryEndTime = 0;
        this.dashEndTime = 0;
        this.nextDashAllowedTime = 0;
        this.lastDashGhostTime = 0;
        this.riposteAvailableUntil = 0;
        this.isCurrentAttackRiposte = false;
        this.hurtEndTime = 0;
        this.invulnerableUntil = 0;

        // Regla Anti-Multi-Hit
        this.hitTargets = new Set();

        // Hitbox frontal para el ataque de espada
        this.attackHitbox = this.scene.add.zone(x, y, SWORD_RANGE_X, SWORD_RANGE_Y);
        this.scene.physics.add.existing(this.attackHitbox, false);
        this.attackHitbox.body.setAllowGravity(false);
        this.attackHitbox.body.enable = false;

        // Zona frontal para el Parry del Escudo Sagrado
        this.parryZone = this.scene.add.zone(x, y, PARRY_ZONE_X, PARRY_ZONE_Y);
        this.scene.physics.add.existing(this.parryZone, false);
        this.parryZone.body.setAllowGravity(false);
        this.parryZone.body.enable = false;

        // Gráficos dinámicos para capa, espada sagrada, luz guía y efectos de combate
        this.capeGfx = this.scene.add.graphics();
        this.capeGfx.setDepth(19);

        this.combatGfx = this.scene.add.graphics();
        this.combatGfx.setDepth(25);

        // Halo suave de iluminación personal alrededor de la esfera de luz del escudo
        this.guideLightHalo = this.scene.add.circle(x, y, 52, 0xfbbf24, 0.09);
        this.guideLightHalo.setDepth(16);

        // Controles de teclado
        this.cursors = this.scene.input.keyboard.createCursorKeys();
        this.keys = this.scene.input.keyboard.addKeys({
            left: Phaser.Input.Keyboard.KeyCodes.A,
            right: Phaser.Input.Keyboard.KeyCodes.D,
            up: Phaser.Input.Keyboard.KeyCodes.W,
            space: Phaser.Input.Keyboard.KeyCodes.SPACE,
            attack: Phaser.Input.Keyboard.KeyCodes.J,
            parry: Phaser.Input.Keyboard.KeyCodes.K,
            dashShift: Phaser.Input.Keyboard.KeyCodes.SHIFT,
            dashL: Phaser.Input.Keyboard.KeyCodes.L
        });
    }

    static generateTextures(scene) {
        if (scene.textures.exists('player_koda')) return;

        const gfx = scene.make.graphics({ x: 0, y: 0, add: false });

        // Capucha y túnica oscura de viajero ancestral (36x48)
        gfx.fillStyle(0x0f172a, 1);
        gfx.fillTriangle(5, 18, 17, 1, 29, 18);
        gfx.fillRect(9, 16, 18, 28);

        // Bufanda / manto tribal en tonos azul pizarra con borde turquesa
        gfx.fillStyle(0x1e293b, 1);
        gfx.fillTriangle(6, 18, 31, 18, 27, 36);
        gfx.lineStyle(1, 0x2dd4bf, 0.85);
        gfx.strokeRect(10, 17, 16, 23);

        // Rostro / máscara ceremonial pálida mirando a la derecha
        gfx.fillStyle(0xe2e8f0, 1);
        gfx.fillRect(16, 8, 11, 11);
        gfx.fillTriangle(16, 19, 27, 19, 22, 23);

        // Sombra de los ojos y mirada determinada cálida
        gfx.fillStyle(0x090d16, 1);
        gfx.fillRect(18, 11, 9, 5);
        gfx.fillStyle(0xfef08a, 1);
        gfx.fillRect(20, 12, 2.5, 3);
        gfx.fillRect(24, 12, 2.5, 3);

        // Emblema luminoso del escudo sagrado en el pecho
        gfx.fillStyle(0xfbbf24, 1);
        gfx.fillCircle(22, 25, 3);

        // Botas oscuras
        gfx.fillStyle(0x090d16, 1);
        gfx.fillRect(10, 42, 6, 6);
        gfx.fillRect(20, 42, 6, 6);

        gfx.generateTexture('player_koda', 36, 48);
        gfx.destroy();
    }

    isInvulnerable(time) {
        return time < this.invulnerableUntil || this.state === PLAYER_STATES.DASH;
    }

    hasRiposteCharged(time) {
        return time < this.riposteAvailableUntil;
    }

    startDash(time) {
        this.state = PLAYER_STATES.DASH;
        this.dashEndTime = time + DASH_DURATION_MS;
        this.nextDashAllowedTime = time + DASH_COOLDOWN_MS;
        this.invulnerableUntil = Math.max(this.invulnerableUntil, time + DASH_DURATION_MS + 40);

        this.attackHitbox.body.enable = false;
        this.parryZone.body.enable = false;

        this.body.setAllowGravity(false);
        this.setVelocity(this.facing * DASH_SPEED, 0);

        if (this.scene.soundManager) {
            this.scene.soundManager.playDash();
        }
        if (this.scene.vfxManager) {
            this.scene.vfxManager.spawnDashGhost(this.x, this.y, this.flipX);
        }
        this.lastDashGhostTime = time;
    }

    startAttack(time) {
        this.state = PLAYER_STATES.ATTACK;
        this.isCurrentAttackRiposte = this.hasRiposteCharged(time);

        if (this.isCurrentAttackRiposte) {
            this.riposteAvailableUntil = 0;
            this.attackEndTime = time + SWORD_ACTIVE_MS + 35;
            this.attackHitbox.setSize(SWORD_RIPOSTE_RANGE_X, SWORD_RIPOSTE_RANGE_Y);
            this.setVelocityX(this.facing * 180);

            if (this.scene.soundManager) {
                this.scene.soundManager.playRiposte();
            }
            if (this.scene.cameras && this.scene.cameras.main) {
                this.scene.cameras.main.shake(110, 0.009);
            }
        } else {
            this.attackEndTime = time + SWORD_ACTIVE_MS;
            this.attackHitbox.setSize(SWORD_RANGE_X, SWORD_RANGE_Y);

            if (this.scene.soundManager) {
                this.scene.soundManager.playSwordSwing();
            }
        }

        this.nextAttackAllowedTime = time + SWORD_COOLDOWN_MS;

        this.hitTargets.clear();
        this.attackHitbox.body.enable = true;
        this.syncCombatZones();
    }

    startParry(time) {
        this.state = PLAYER_STATES.PARRY_ACTIVE;
        this.parryActiveEndTime = time + PARRY_ACTIVE_MS;
        this.parryRecoveryEndTime = time + PARRY_ACTIVE_MS + PARRY_RECOVERY_MS;

        this.setVelocityX(this.body.velocity.x * 0.25);

        this.parryZone.body.enable = true;
        this.syncCombatZones();
    }

    completeSuccessfulParry(time) {
        this.parryZone.body.enable = false;
        this.state = PLAYER_STATES.PARRY_RECOVERY;
        this.parryActiveEndTime = time;
        this.parryRecoveryEndTime = time + 90;
        this.riposteAvailableUntil = time + RIPOSTE_WINDOW_MS;
    }

    takeDamage(amount, sourceX, time) {
        if (this.state === PLAYER_STATES.DEAD || this.isInvulnerable(time)) {
            return false;
        }

        this.hp = Math.max(0, this.hp - amount);

        this.body.setAllowGravity(true);
        this.attackHitbox.body.enable = false;
        this.parryZone.body.enable = false;
        this.hitTargets.clear();

        this.invulnerableUntil = time + INVULNERABILITY_MS;
        this.hurtEndTime = time + HURT_LOCK_MS;

        if (this.hp <= 0) {
            this.state = PLAYER_STATES.DEAD;
            this.setVelocity(0, 0);
            this.combatGfx.clear();
            this.capeGfx.clear();
            return true;
        }

        this.state = PLAYER_STATES.HURT;

        const pushDir = this.x < sourceX ? -1 : 1;
        this.setVelocity(pushDir * KNOCKBACK_X, KNOCKBACK_Y);

        return true;
    }

    resetCombatState() {
        this.state = PLAYER_STATES.IDLE;
        this.body.setAllowGravity(true);
        this.attackHitbox.body.enable = false;
        this.parryZone.body.enable = false;
        this.hitTargets.clear();
        this.attackEndTime = 0;
        this.nextAttackAllowedTime = 0;
        this.parryActiveEndTime = 0;
        this.parryRecoveryEndTime = 0;
        this.dashEndTime = 0;
        this.nextDashAllowedTime = 0;
        this.riposteAvailableUntil = 0;
        this.isCurrentAttackRiposte = false;
        this.hurtEndTime = 0;
        this.invulnerableUntil = 0;
        this.setAlpha(1);
        this.clearTint();
        this.combatGfx.clear();
        this.capeGfx.clear();
    }

    syncCombatZones() {
        const rangeX = this.isCurrentAttackRiposte ? SWORD_RIPOSTE_RANGE_X : SWORD_RANGE_X;
        const attackOffsetX = this.facing * (14 + rangeX / 2);
        this.attackHitbox.setPosition(this.x + attackOffsetX, this.y - 2);
        this.attackHitbox.body.updateFromGameObject();

        const parryOffsetX = this.facing * (10 + PARRY_ZONE_X / 2);
        this.parryZone.setPosition(this.x + parryOffsetX, this.y);
        this.parryZone.body.updateFromGameObject();
    }

    drawDynamicCapeAndBlade(time) {
        this.capeGfx.clear();

        const isMoving = Math.abs(this.body.velocity.x) > 10;
        const waveSpeed = isMoving ? 0.018 : 0.006;
        const waveAmp = isMoving ? 11 : 4;
        const riposteReady = this.hasRiposteCharged(time);

        // Capa ondeando con el movimiento dentro de la cueva
        for (let i = 0; i < 4; i++) {
            const wave = Math.sin(time * waveSpeed + i * 1.3) * waveAmp;
            const startX = this.x - this.facing * 4;
            const startY = this.y - 6 + i * 5;
            const endX = this.x - this.facing * (16 + i * 3 + Math.abs(wave * 0.6)) + wave * 0.4;
            const endY = startY + 14 + Math.cos(time * waveSpeed + i) * 3;

            this.capeGfx.lineStyle(4 - i * 0.5, i % 2 === 0 ? 0x0f172a : 0x1e293b, 0.92);
            this.capeGfx.beginPath();
            this.capeGfx.moveTo(startX, startY);
            this.capeGfx.lineTo((startX + endX) / 2, startY + 7 + wave * 0.3);
            this.capeGfx.lineTo(endX, endY);
            this.capeGfx.strokePath();
        }

        // Esfera de Luz protectora del Escudo Sagrado flotando suavemente junto a Koda
        const orbX = this.x - this.facing * 12 + Math.cos(time * 0.003) * 3;
        const orbY = this.y - 20 + Math.sin(time * 0.0045) * 4;
        const orbPulse = 0.75 + Math.sin(time * 0.006) * 0.25;

        if (this.guideLightHalo) {
            this.guideLightHalo.setPosition(orbX, orbY);
            this.guideLightHalo.setAlpha(0.07 + orbPulse * 0.05);
            this.guideLightHalo.setScale(0.95 + orbPulse * 0.12);
        }

        this.capeGfx.fillStyle(0xfbbf24, 0.28 * orbPulse);
        this.capeGfx.fillCircle(orbX, orbY, 9);
        this.capeGfx.fillStyle(0xfef08a, 0.95);
        this.capeGfx.fillCircle(orbX, orbY, 3.6);

        // Espada Sagrada en mano cuando no está ejecutando un corte activo
        if (this.state !== PLAYER_STATES.ATTACK) {
            const handX = this.x + this.facing * 9;
            const handY = this.y + 4 + Math.sin(time * 0.006) * 1.5;
            const tipX = handX + this.facing * 16;
            const tipY = handY - 12;

            if (riposteReady) {
                this.capeGfx.lineStyle(6, 0xfbbf24, 0.55 + Math.sin(time * 0.025) * 0.25);
                this.capeGfx.lineBetween(handX, handY, tipX + this.facing * 4, tipY - 3);
            }

            // Empuñadura dorada ancestral
            this.capeGfx.fillStyle(0xfbbf24, 1);
            this.capeGfx.fillRect(handX - 2, handY - 2, 4, 4);

            // Hoja sagrada curva con filo luminoso cian
            this.capeGfx.lineStyle(3, riposteReady ? 0xfef08a : 0xe2e8f0, 1);
            this.capeGfx.beginPath();
            this.capeGfx.moveTo(handX, handY);
            this.capeGfx.lineTo(handX + this.facing * 10, handY - 3);
            this.capeGfx.lineTo(tipX, tipY);
            this.capeGfx.strokePath();

            this.capeGfx.lineStyle(1.5, 0x22d3ee, 0.95);
            this.capeGfx.lineBetween(handX + this.facing * 4, handY - 2, tipX, tipY);
        }
    }

    drawCombatVisuals(time) {
        this.combatGfx.clear();
        this.drawDynamicCapeAndBlade(time);

        if (this.state === PLAYER_STATES.ATTACK) {
            const duration = this.isCurrentAttackRiposte ? SWORD_ACTIVE_MS + 35 : SWORD_ACTIVE_MS;
            const progress = Phaser.Math.Clamp(
                1 - (this.attackEndTime - time) / duration,
                0,
                1
            );
            const reach = this.isCurrentAttackRiposte ? SWORD_RIPOSTE_RANGE_X : SWORD_RANGE_X;
            const spreadY = this.isCurrentAttackRiposte ? 32 : 22;
            const centerX = this.x + this.facing * 14;
            const tipX = this.x + this.facing * (16 + reach);

            // Estela de media luna (Dorada/Cian radiante si es Riposte)
            const outerColor = this.isCurrentAttackRiposte ? 0xfbbf24 : 0x2dd4bf;
            const outerWidth = this.isCurrentAttackRiposte ? 16 : 10;

            this.combatGfx.lineStyle(outerWidth, outerColor, 0.55 * (1 - progress * 0.3));
            this.combatGfx.beginPath();
            this.combatGfx.moveTo(centerX, this.y - spreadY);
            this.combatGfx.lineTo(tipX, this.y);
            this.combatGfx.lineTo(centerX + this.facing * 8, this.y + spreadY);
            this.combatGfx.strokePath();

            this.combatGfx.lineStyle(this.isCurrentAttackRiposte ? 8 : 5, 0x22d3ee, 0.95);
            this.combatGfx.beginPath();
            this.combatGfx.moveTo(centerX + this.facing * 4, this.y - spreadY * 0.8 + progress * 8);
            this.combatGfx.lineTo(tipX, this.y);
            this.combatGfx.lineTo(centerX + this.facing * 6, this.y + spreadY * 0.8 - progress * 8);
            this.combatGfx.strokePath();

            this.combatGfx.lineStyle(3, 0xfef08a, 1);
            this.combatGfx.lineBetween(this.x + this.facing * 8, this.y - 6 + progress * 12, tipX, this.y);
        } else if (this.state === PLAYER_STATES.PARRY_ACTIVE) {
            const shieldX = this.x + this.facing * 22;

            // Barrera armónica del Escudo Sagrado iluminada por la Esfera de Luz
            this.combatGfx.fillStyle(0xfbbf24, 0.16);
            this.combatGfx.fillCircle(shieldX, this.y, 20);

            this.combatGfx.lineStyle(3, 0x22d3ee, 1);
            this.combatGfx.strokeCircle(shieldX, this.y, 18);

            this.combatGfx.lineStyle(2.5, 0xfbbf24, 0.98);
            this.combatGfx.beginPath();
            this.combatGfx.moveTo(shieldX - this.facing * 5, this.y - 22);
            this.combatGfx.lineTo(shieldX + this.facing * 10, this.y);
            this.combatGfx.lineTo(shieldX - this.facing * 5, this.y + 22);
            this.combatGfx.strokePath();

            this.combatGfx.fillStyle(0xfef08a, 1);
            this.combatGfx.fillCircle(shieldX, this.y, 4.5);
        } else if (this.state === PLAYER_STATES.PARRY_RECOVERY) {
            const shieldX = this.x + this.facing * 18;
            this.combatGfx.lineStyle(1.5, 0x64748b, 0.5);
            this.combatGfx.strokeCircle(shieldX, this.y, 12);
        } else if (this.state === PLAYER_STATES.DASH) {
            this.combatGfx.lineStyle(2, 0x22d3ee, 0.85);
            this.combatGfx.lineBetween(this.x - this.facing * 28, this.y - 10, this.x + this.facing * 8, this.y - 10);
            this.combatGfx.lineStyle(2, 0xfbbf24, 0.85);
            this.combatGfx.lineBetween(this.x - this.facing * 34, this.y + 6, this.x + this.facing * 4, this.y + 6);
        }
    }

    update(time) {
        if (this.state === PLAYER_STATES.DEAD) {
            this.combatGfx.clear();
            this.capeGfx.clear();
            return;
        }

        if (this.state === PLAYER_STATES.DASH) {
            this.setAlpha(0.65);
            if (time - this.lastDashGhostTime >= 35 && this.scene.vfxManager) {
                this.scene.vfxManager.spawnDashGhost(this.x, this.y, this.flipX);
                this.lastDashGhostTime = time;
            }
            if (time >= this.dashEndTime) {
                this.body.setAllowGravity(true);
                this.setVelocityX(this.facing * RUN_SPEED * 0.6);
                const onGroundNow = this.body.blocked.down || this.body.touching.down;
                this.state = onGroundNow ? PLAYER_STATES.IDLE : PLAYER_STATES.FALL;
            } else {
                this.setVelocity(this.facing * DASH_SPEED, 0);
                this.syncCombatZones();
                this.drawCombatVisuals(time);
                return;
            }
        }

        if (this.isInvulnerable(time)) {
            const flicker = Math.floor(time / 55) % 2 === 0;
            this.setAlpha(flicker ? 0.35 : 1);
        } else if (this.alpha !== 1) {
            this.setAlpha(1);
        }

        const onGround = this.body.blocked.down || this.body.touching.down;

        if (onGround) {
            this.lastGroundedTime = time;
            if (this.body.velocity.y >= 0) {
                this.isJumping = false;
                this.jumpCutApplied = false;
            }
        }

        if (this.state === PLAYER_STATES.HURT) {
            if (time >= this.hurtEndTime) {
                this.state = onGround ? PLAYER_STATES.IDLE : PLAYER_STATES.FALL;
            } else {
                this.syncCombatZones();
                this.drawCombatVisuals(time);
                return;
            }
        }

        if (this.state === PLAYER_STATES.ATTACK && time >= this.attackEndTime) {
            this.attackHitbox.body.enable = false;
            this.isCurrentAttackRiposte = false;
            this.state = onGround ? PLAYER_STATES.IDLE : PLAYER_STATES.FALL;
        }

        if (this.state === PLAYER_STATES.PARRY_ACTIVE && time >= this.parryActiveEndTime) {
            this.parryZone.body.enable = false;
            this.state = PLAYER_STATES.PARRY_RECOVERY;
        }

        if (this.state === PLAYER_STATES.PARRY_RECOVERY && time >= this.parryRecoveryEndTime) {
            this.state = onGround ? PLAYER_STATES.IDLE : PLAYER_STATES.FALL;
        }

        const dashJustPressed =
            Phaser.Input.Keyboard.JustDown(this.keys.dashShift) ||
            Phaser.Input.Keyboard.JustDown(this.keys.dashL);

        if (dashJustPressed && time >= this.nextDashAllowedTime) {
            this.startDash(time);
            this.syncCombatZones();
            this.drawCombatVisuals(time);
            return;
        }

        const busyInCombatAction =
            this.state === PLAYER_STATES.ATTACK ||
            this.state === PLAYER_STATES.PARRY_ACTIVE;

        const parryJustPressed = Phaser.Input.Keyboard.JustDown(this.keys.parry);
        const attackJustPressed = Phaser.Input.Keyboard.JustDown(this.keys.attack);

        if (!busyInCombatAction) {
            if (parryJustPressed && time >= this.parryRecoveryEndTime) {
                this.startParry(time);
            } else if (
                attackJustPressed &&
                (time >= this.nextAttackAllowedTime || this.hasRiposteCharged(time))
            ) {
                this.startAttack(time);
            }
        }

        const moveLeft = this.cursors.left.isDown || this.keys.left.isDown;
        const moveRight = this.cursors.right.isDown || this.keys.right.isDown;
        const inParryLock =
            this.state === PLAYER_STATES.PARRY_ACTIVE ||
            this.state === PLAYER_STATES.PARRY_RECOVERY;

        if (inParryLock && onGround) {
            this.setVelocityX(0);
        } else {
            if (moveLeft && !moveRight) {
                this.setVelocityX(-RUN_SPEED);
                if (this.state !== PLAYER_STATES.ATTACK && !inParryLock) {
                    this.facing = -1;
                    this.setFlipX(true);
                }
            } else if (moveRight && !moveLeft) {
                this.setVelocityX(RUN_SPEED);
                if (this.state !== PLAYER_STATES.ATTACK && !inParryLock) {
                    this.facing = 1;
                    this.setFlipX(false);
                }
            } else {
                this.setVelocityX(0);
            }
        }

        const jumpJustPressed =
            Phaser.Input.Keyboard.JustDown(this.cursors.up) ||
            Phaser.Input.Keyboard.JustDown(this.keys.up) ||
            Phaser.Input.Keyboard.JustDown(this.keys.space);

        if (jumpJustPressed && !inParryLock) {
            this.lastJumpPressedTime = time;
        }

        const withinJumpBuffer = (time - this.lastJumpPressedTime) <= JUMP_BUFFER;
        const withinCoyoteTime = onGround || (time - this.lastGroundedTime) <= COYOTE_TIME;

        if (withinJumpBuffer && withinCoyoteTime && !this.isJumping && !inParryLock) {
            this.setVelocityY(JUMP_VELOCITY);
            this.isJumping = true;
            this.jumpCutApplied = false;
            this.lastJumpPressedTime = -9999;
            this.lastGroundedTime = -9999;

            if (this.scene.soundManager) {
                this.scene.soundManager.playJump();
            }
        }

        const jumpHeld =
            this.cursors.up.isDown ||
            this.keys.up.isDown ||
            this.keys.space.isDown;

        if (!jumpHeld && this.body.velocity.y < 0 && !this.jumpCutApplied) {
            this.setVelocityY(this.body.velocity.y * 0.5);
            this.jumpCutApplied = true;
        }

        if (
            this.state !== PLAYER_STATES.ATTACK &&
            this.state !== PLAYER_STATES.PARRY_ACTIVE &&
            this.state !== PLAYER_STATES.PARRY_RECOVERY &&
            this.state !== PLAYER_STATES.HURT
        ) {
            this.updateLocomotionState(onGround);
        }

        this.syncCombatZones();
        this.drawCombatVisuals(time);
    }

    updateLocomotionState(onGround) {
        if (!onGround) {
            if (this.body.velocity.y < 0) {
                this.state = PLAYER_STATES.RISE;
            } else {
                this.state = PLAYER_STATES.FALL;
            }
        } else {
            if (Math.abs(this.body.velocity.x) > 0) {
                this.state = PLAYER_STATES.RUN;
            } else {
                this.state = PLAYER_STATES.IDLE;
            }
        }
    }
}