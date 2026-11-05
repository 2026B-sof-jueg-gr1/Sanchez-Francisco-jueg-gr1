// src/systems/CombatSystem.js
import { DAMAGE_PER_HIT, RIPOSTE_DAMAGE } from '../constants.js';
import { PLAYER_STATES } from '../entities/Player.js';

export class CombatSystem {
    constructor(scene, player) {
        this.scene = scene;
        this.player = player;
        this.enemies = [];
    }

    registerEnemy(enemy) {
        if (enemy && !this.enemies.includes(enemy)) {
            this.enemies.push(enemy);
        }
    }

    clearEnemies() {
        for (const enemy of this.enemies) {
            if (enemy && typeof enemy.cleanup === 'function') {
                enemy.cleanup();
            }
        }
        this.enemies = [];
    }

    update(time) {
        if (!this.player || this.player.state === PLAYER_STATES.DEAD) {
            return;
        }

        // Actualizar la FSM de todos los enemigos activos en la sala actual
        for (const enemy of this.enemies) {
            if (enemy && enemy.active && typeof enemy.update === 'function') {
                enemy.update(time, this.player);
            }
        }

        // 1. Resolver ataque de espada del jugador contra enemigos (con regla Anti-Multi-Hit)
        if (
            this.player.state === PLAYER_STATES.ATTACK &&
            this.player.attackHitbox.body.enable
        ) {
            for (const enemy of this.enemies) {
                if (!enemy || !enemy.active || enemy.state === 'defeated') continue;

                // Regla Anti-Multi-Hit: ignorar si este swing ya golpeó a este enemigo
                if (this.player.hitTargets.has(enemy)) continue;

                // Verificar que el enemigo esté frente al jugador
                const isInFront = (enemy.x - this.player.x) * this.player.facing >= -14;
                if (!isInFront) continue;

                const hitOverlap = this.scene.physics.overlap(this.player.attackHitbox, enemy);
                if (hitOverlap) {
                    this.player.hitTargets.add(enemy);
                    this.resolveSwordHitOnEnemy(enemy, time);
                }
            }
        }

        // 2. Resolver ataques activos de los enemigos (Parry frontal vs Daño directo)
        for (const enemy of this.enemies) {
            if (!enemy || !enemy.active || enemy.state === 'defeated') continue;

            // Si el enemigo tiene una hitbox de ataque activa y aún no se ha resuelto en este golpe
            if (
                enemy.state === 'active' &&
                enemy.attackHitbox &&
                enemy.attackHitbox.body &&
                enemy.attackHitbox.body.enable &&
                !enemy.currentAttackResolved
            ) {
                const parryOverlaps =
                    this.scene.physics.overlap(enemy.attackHitbox, this.player.parryZone) ||
                    this.scene.physics.overlap(enemy.attackHitbox, this.player);

                // Evaluar condiciones estrictas del Parry (GDD Sección 5.2)
                const dirToAttacker = enemy.x >= this.player.x ? 1 : -1;
                const isFacingAttacker = this.player.facing === dirToAttacker;
                const isParryable = enemy.isCurrentAttackParryable !== false;

                if (
                    this.player.state === PLAYER_STATES.PARRY_ACTIVE &&
                    isFacingAttacker &&
                    isParryable &&
                    parryOverlaps
                ) {
                    this.resolveSuccessfulParry(enemy, time);
                    continue;
                }

                // Si no hubo Parry válido, comprobar si el ataque impacta el cuerpo del jugador
                const hitsPlayerBody = this.scene.physics.overlap(
                    enemy.attackHitbox,
                    this.player
                );
                if (hitsPlayerBody) {
                    enemy.currentAttackResolved = true;
                    this.applyDamageToPlayer(enemy.x, DAMAGE_PER_HIT, time);
                    continue;
                }
            }

            // 2b. Resolver peligros abisales invocados por el jefe (Tentáculos y Ondas Rastreras Inbloqueables)
            if (enemy.activeHazards && enemy.activeHazards.length > 0) {
                for (const hz of enemy.activeHazards) {
                    if (
                        hz.state === 'active' &&
                        !hz.resolved &&
                        hz.hitbox &&
                        hz.hitbox.body &&
                        hz.hitbox.body.enable
                    ) {
                        if (this.scene.physics.overlap(hz.hitbox, this.player)) {
                            hz.resolved = true;
                            this.applyDamageToPlayer(hz.x, DAMAGE_PER_HIT, time);
                        }
                    }
                }
            }

            // 3. Resolver daño por contacto directo con el cuerpo del enemigo (si no está aturdido)
            if (
                enemy.state !== 'staggered' &&
                enemy.contactDamageEnabled !== false &&
                this.scene.physics.overlap(this.player, enemy)
            ) {
                this.applyDamageToPlayer(enemy.x, DAMAGE_PER_HIT, time);
            }
        }
    }

    resolveSwordHitOnEnemy(enemy, time) {
        const isRiposte = this.player.isCurrentAttackRiposte;
        const dmg = isRiposte ? RIPOSTE_DAMAGE : DAMAGE_PER_HIT;

        if (typeof enemy.takeDamage === 'function') {
            enemy.takeDamage(dmg, this.player.facing, time);
        } else {
            enemy.hp = Math.max(0, (enemy.hp || 1) - dmg);
        }

        if (this.scene.soundManager) {
            this.scene.soundManager.playSwordHit();
        }

        if (this.scene.cameras && this.scene.cameras.main) {
            this.scene.cameras.main.shake(isRiposte ? 160 : 75, isRiposte ? 0.012 : 0.004);
        }

        if (isRiposte && this.scene.showNotification) {
            this.scene.showNotification('¡CONTRAATAQUE LETAL (RIPOSTE x2)!');
        }

        const impactX = (this.player.x + enemy.x) / 2;
        const impactY = enemy.y;
        this.spawnHitSpark(impactX, impactY);
    }

    resolveSuccessfulParry(enemy, time) {
        // 1. Marcar el ataque como resuelto y desactivar su hitbox inmediatamente
        enemy.currentAttackResolved = true;
        if (enemy.attackHitbox && enemy.attackHitbox.body) {
            enemy.attackHitbox.body.enable = false;
        }

        // 2. Terminar ventana activa del jugador y pasar a recuperación
        this.player.completeSuccessfulParry(time);

        // 3. Aplicar 1 de daño y cambiar al enemigo a estado 'staggered'
        if (typeof enemy.onParried === 'function') {
            enemy.onParried(DAMAGE_PER_HIT, time);
        } else {
            enemy.state = 'staggered';
            enemy.hp = Math.max(0, (enemy.hp || 1) - DAMAGE_PER_HIT);
        }

        // 4. Sonido metálico alto, anillo cian (#22d3ee) y Hit-Stop de 65 ms
        if (this.scene.soundManager) {
            this.scene.soundManager.playParry();
        }

        const contactX = this.player.x + this.player.facing * 24;
        const contactY = this.player.y - 4;
        if (this.scene.vfxManager) {
            this.scene.vfxManager.triggerParryEffect(contactX, contactY);
        } else {
            this.spawnParryBurst(contactX, contactY);
        }

        if (this.scene.showNotification) {
            this.scene.showNotification('¡PARRY! PRESIONA [J] PARA RIPOSTE LETAL');
        }
    }

    applyDamageToPlayer(sourceX, amount, time) {
        const damaged = this.player.takeDamage(amount, sourceX, time);
        if (!damaged) return;

        if (this.scene.soundManager) {
            this.scene.soundManager.playDamage();
        }

        if (this.scene.cameras && this.scene.cameras.main) {
            this.scene.cameras.main.shake(150, 0.01);
        }

        if (this.scene.updateHUD) {
            this.scene.updateHUD();
        }

        this.spawnDamageFlash(this.player.x, this.player.y);

        // Si la salud llega a cero, activar flujo de muerte y reaparición en Checkpoint
        if (this.player.hp <= 0) {
            if (this.scene.showNotification) {
                this.scene.showNotification('HAS CAÍDO - REAPARECIENDO...');
            }
            this.scene.time.delayedCall(550, () => {
                if (this.scene.roomManager) {
                    this.scene.roomManager.respawnAtCheckpoint();
                }
            });
        }
    }

    spawnHitSpark(x, y) {
        const spark = this.scene.add.rectangle(x, y, 14, 14, 0xf0f6fc);
        spark.setRotation(Math.PI / 4);
        spark.setDepth(40);

        this.scene.tweens.add({
            targets: spark,
            scaleX: 2.2,
            scaleY: 0.3,
            alpha: 0,
            duration: 140,
            onComplete: () => spark.destroy()
        });
    }

    spawnParryBurst(x, y) {
        // Anillo exterior cian brillante
        const ring = this.scene.add.rectangle(x, y, 22, 22);
        ring.setStrokeStyle(3, 0x22d3ee);
        ring.setRotation(Math.PI / 4);
        ring.setDepth(45);

        // Destello interior blanco
        const core = this.scene.add.rectangle(x, y, 14, 14, 0xf0f6fc);
        core.setDepth(46);

        this.scene.tweens.add({
            targets: ring,
            scaleX: 3.4,
            scaleY: 3.4,
            alpha: 0,
            duration: 280,
            onComplete: () => ring.destroy()
        });

        this.scene.tweens.add({
            targets: core,
            scaleX: 0.2,
            scaleY: 0.2,
            alpha: 0,
            duration: 200,
            onComplete: () => core.destroy()
        });
    }

    spawnDamageFlash(x, y) {
        const burst = this.scene.add.rectangle(x, y, 32, 48);
        burst.setStrokeStyle(3, 0xf59e0b);
        burst.setDepth(42);

        this.scene.tweens.add({
            targets: burst,
            scaleX: 1.8,
            scaleY: 1.4,
            alpha: 0,
            duration: 220,
            onComplete: () => burst.destroy()
        });
    }
}