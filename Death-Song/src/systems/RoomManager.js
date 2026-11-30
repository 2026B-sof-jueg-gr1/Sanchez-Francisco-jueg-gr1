// src/systems/RoomManager.js
import { GAME_WIDTH, GAME_HEIGHT, PLAYER_MAX_HP } from '../constants.js';
import { Sentry } from '../entities/Sentry.js';
import { ShardKeeper } from '../entities/ShardKeeper.js';
import { CaveEnvironment } from './CaveEnvironment.js';

export const ROOM_NAMES = {
    1: 'SALA 1: UMBRAL DEL ECO SILENTE',
    2: 'SALA 2: GRUTA DEL VIGÍA CORROMPIDO',
    3: 'SALA 3: CÁMARA DEL TRONO SUMERGIDO'
};

export class RoomManager {
    constructor(scene, player, combatSystem = null) {
        this.scene = scene;
        this.player = player;
        this.combatSystem = combatSystem;
        this.currentRoomId = 1;

        this.caveEnv = new CaveEnvironment(scene);

        this.checkpointData = {
            roomId: 1,
            x: 120,
            y: 440,
            activated: false
        };

        this.platforms = this.scene.physics.add.staticGroup();
        this.doors = this.scene.physics.add.staticGroup();
        this.checkpoints = this.scene.physics.add.staticGroup();
        this.enemiesGroup = this.scene.physics.add.group();
        this.decorations = [];

        this.exitDoorRoom3 = null;
        this.isRoom3ExitSealed = true;
        this.isTransitioning = false;

        this.scene.physics.add.collider(this.player, this.platforms);
        this.scene.physics.add.collider(this.enemiesGroup, this.platforms);

        this.scene.physics.add.overlap(
            this.player,
            this.doors,
            this.handleDoorOverlap,
            null,
            this
        );

        this.scene.physics.add.overlap(
            this.player,
            this.checkpoints,
            this.handleCheckpointOverlap,
            null,
            this
        );
    }

    loadRoom(roomId, spawnX, spawnY) {
        this.isTransitioning = true;
        this.currentRoomId = roomId;

        this.clearCurrentRoom();

        let roomWidth = GAME_WIDTH;

        if (roomId === 1) {
            roomWidth = 1280;
            this.caveEnv.buildCaveBackdrop(roomWidth, 0x22d3ee);
            this.buildRoom1(roomWidth);
        } else if (roomId === 2) {
            roomWidth = 1440;
            this.caveEnv.buildCaveBackdrop(roomWidth, 0x2dd4bf);
            this.buildRoom2(roomWidth);
        } else if (roomId === 3) {
            roomWidth = 1080;
            this.caveEnv.buildCaveBackdrop(roomWidth, 0x818cf8);
            this.buildRoom3(roomWidth);
        }

        this.scene.physics.world.setBounds(0, 0, roomWidth, GAME_HEIGHT + 200);
        this.scene.physics.world.setBoundsCollision(true, true, true, false);

        this.scene.cameras.main.setBounds(0, 0, roomWidth, GAME_HEIGHT);

        this.player.setPosition(spawnX, spawnY);
        this.player.setVelocity(0, 0);

        if (this.scene.onRoomChanged) {
            this.scene.onRoomChanged(roomId, ROOM_NAMES[roomId]);
        }

        this.scene.time.delayedCall(150, () => {
            this.isTransitioning = false;
        });
    }

    clearCurrentRoom() {
        this.platforms.clear(true, true);
        this.doors.clear(true, true);
        this.checkpoints.clear(true, true);

        if (this.combatSystem) {
            this.combatSystem.clearEnemies();
        }
        this.enemiesGroup.clear(false, false);

        this.caveEnv.clear();

        this.decorations.forEach((obj) => {
            if (obj && typeof obj.destroy === 'function') {
                obj.destroy();
            }
        });
        this.decorations = [];
        this.exitDoorRoom3 = null;
    }

    buildRoom1(roomWidth) {
        // Arcos de roca subterránea y raíces bioluminiscentes
        this.caveEnv.createCaveRockArch(230, 290, 130, 440, 0.82);
        this.caveEnv.createCaveRockArch(650, 260, 150, 480, 0.82);
        this.caveEnv.createCaveRockArch(1040, 290, 130, 440, 0.82);

        this.caveEnv.createGlowingVine(180, 115, 0x22d3ee);
        this.caveEnv.createGlowingVine(490, 90, 0x2dd4bf);
        this.caveEnv.createGlowingVine(830, 130, 0x818cf8);
        this.caveEnv.createGlowingVine(1110, 100, 0x22d3ee);

        // Suelo izquierdo y derecho con foso subterráneo intermedio
        this.createPlatform(280, 520, 560, 40, 0x131d2e);
        this.createPlatform(1010, 520, 540, 40, 0x131d2e);

        // 3 salientes rocosos escalonados
        this.createPlatform(340, 420, 160, 20, 0x1a273d);
        this.createPlatform(650, 350, 180, 20, 0x1a273d);
        this.createPlatform(940, 280, 160, 20, 0x1a273d);

        // Hongos bioluminiscentes iluminando el recorrido
        this.caveEnv.createMushroomCluster(110, 500, 'cyan', 1.15);
        this.caveEnv.createMushroomCluster(470, 500, 'emerald', 0.95);
        this.caveEnv.createMushroomCluster(340, 410, 'cyan', 0.8);
        this.caveEnv.createMushroomCluster(665, 340, 'indigo', 0.9);
        this.caveEnv.createMushroomCluster(930, 270, 'emerald', 0.85);
        this.caveEnv.createMushroomCluster(840, 500, 'cyan', 1.1);
        this.caveEnv.createMushroomCluster(1150, 500, 'amber', 0.9);

        // Paso hacia Sala 2
        this.createDoor(roomWidth - 36, 460, 2, 80, 450, false);
    }

    buildRoom2(roomWidth) {
        this.caveEnv.createCaveRockArch(280, 280, 135, 460, 0.85);
        this.caveEnv.createCaveRockArch(750, 250, 165, 500, 0.85);
        this.caveEnv.createCaveRockArch(1200, 280, 135, 460, 0.85);

        this.caveEnv.createGlowingVine(240, 110, 0x2dd4bf);
        this.caveEnv.createGlowingVine(610, 95, 0x818cf8);
        this.caveEnv.createGlowingVine(920, 120, 0x22d3ee);
        this.caveEnv.createGlowingVine(1260, 105, 0xfbbf24);

        // Suelo de entrada y saliente táctico de retirada
        this.createPlatform(210, 520, 420, 40, 0x131d2e);
        this.createPlatform(260, 390, 150, 20, 0x1a273d);

        // Puente de piedra central donde patrulla el Vigía Corrompido
        this.createPlatform(750, 470, 460, 30, 0x1a273d);

        const sentry = new Sentry(this.scene, 760, 420, 560, 940);
        this.enemiesGroup.add(sentry);
        sentry.body.setGravityY(900);
        if (this.combatSystem) {
            this.combatSystem.registerEnemy(sentry);
        }

        // Suelo derecho del Altar de Resonancia
        this.createPlatform(1260, 520, 360, 40, 0x131d2e);

        // Hongos bioluminiscentes para leer el combate con claridad
        this.caveEnv.createMushroomCluster(140, 500, 'emerald', 1.0);
        this.caveEnv.createMushroomCluster(260, 380, 'cyan', 0.8);
        this.caveEnv.createMushroomCluster(565, 455, 'indigo', 0.95);
        this.caveEnv.createMushroomCluster(930, 455, 'cyan', 0.95);
        this.caveEnv.createMushroomCluster(1125, 500, 'amber', 0.9);
        this.caveEnv.createMushroomCluster(1310, 500, 'emerald', 1.05);

        // Altar de Resonancia (Checkpoint)
        this.createCheckpoint(1180, 468);

        this.createDoor(36, 460, 1, 1180, 450, false);
        this.createDoor(roomWidth - 36, 460, 3, 90, 450, false);
    }

    buildRoom3(roomWidth) {
        for (let x = 160; x < roomWidth; x += 220) {
            this.caveEnv.createCaveRockArch(x, 260, 118, 520, 0.9);
            this.caveEnv.createGlowingVine(x, 85 + (x % 45), x % 440 === 160 ? 0x818cf8 : 0x22d3ee);
        }

        // Suelo de la Cámara del Trono Sumergido
        this.createPlatform(roomWidth / 2, 520, roomWidth, 40, 0x131d2e);
        this.createPlatform(12, 260, 24, 520, 0x131d2e);

        // Cúmulos bioluminiscentes a los lados de la arena para no estorbar los avisos del jefe
        this.caveEnv.createMushroomCluster(95, 500, 'cyan', 1.2);
        this.caveEnv.createMushroomCluster(340, 500, 'indigo', 0.9);
        this.caveEnv.createMushroomCluster(680, 500, 'indigo', 0.9);
        this.caveEnv.createMushroomCluster(940, 500, 'emerald', 1.15);

        this.exitDoorRoom3 = this.createDoor(
            roomWidth - 36,
            460,
            'VICTORY',
            0,
            0,
            this.isRoom3ExitSealed
        );

        if (this.isRoom3ExitSealed) {
            const boss = new ShardKeeper(
                this.scene,
                740,
                430,
                80,
                roomWidth - 90,
                () => {
                    this.unsealRoom3Exit();
                    if (this.scene.showNotification) {
                        this.scene.showNotification('¡EL CANTO SE HA QUEBRADO! EL PASO ESTÁ ABIERTO');
                    }
                }
            );
            this.enemiesGroup.add(boss);
            boss.body.setGravityY(900);
            if (this.combatSystem) {
                this.combatSystem.registerEnemy(boss);
            }
        }
    }

    createPlatform(x, y, width, height, color) {
        const rect = this.scene.add.rectangle(x, y, width, height, color);
        rect.setStrokeStyle(2, 0x1e293b);
        this.scene.physics.add.existing(rect, true);
        this.platforms.add(rect);

        this.caveEnv.decorateCavePlatform(x, y, width, height);
        return rect;
    }

    createDoor(x, y, targetRoom, targetX, targetY, isSealed) {
        const fillColor = isSealed ? 0x260c19 : 0x0b1a2a;
        const strokeColor = isSealed ? 0xe11d48 : 0x2dd4bf;

        // Marco de piedra tallada del pasaje subterráneo
        const door = this.scene.add.rectangle(x, y, 40, 84, fillColor);
        door.setStrokeStyle(3, strokeColor);

        const innerAura = this.scene.add.ellipse(x, y, 18, 60, strokeColor, 0.72);
        const outerGlow = this.scene.add.circle(x, y, 42, strokeColor, 0.14);
        outerGlow.setDepth(-2);
        this.decorations.push(innerAura, outerGlow);

        this.scene.physics.add.existing(door, true);
        door.targetRoom = targetRoom;
        door.targetX = targetX;
        door.targetY = targetY;
        door.isSealed = isSealed;
        door.innerLine = innerAura;
        door.outerGlow = outerGlow;

        this.doors.add(door);
        return door;
    }

    unsealRoom3Exit() {
        this.isRoom3ExitSealed = false;
        if (this.exitDoorRoom3) {
            this.exitDoorRoom3.isSealed = false;
            this.exitDoorRoom3.setFillStyle(0x0b1a2a);
            this.exitDoorRoom3.setStrokeStyle(3, 0x2dd4bf);
            if (this.exitDoorRoom3.innerLine) {
                this.exitDoorRoom3.innerLine.setFillStyle(0x2dd4bf, 0.85);
            }
            if (this.exitDoorRoom3.outerGlow) {
                this.exitDoorRoom3.outerGlow.setFillStyle(0x2dd4bf, 0.2);
            }
        }
    }

    /**
     * Crea el Altar de Resonancia (Piedra Rúnica ancestral con luz cálida).
     */
    createCheckpoint(x, y) {
        const isActive =
            this.checkpointData.activated &&
            this.checkpointData.roomId === this.currentRoomId;

        const strokeColor = isActive ? 0xfbbf24 : 0x2dd4bf;
        const coreColor = isActive ? 0xfef08a : 0x64748b;

        // Monolito de piedra rúnica
        const monolith = this.scene.add.rectangle(x, y + 6, 30, 54, 0x132033);
        monolith.setStrokeStyle(2, strokeColor);

        // Cristal/eco flotante sobre el monolito
        const crystal = this.scene.add.rectangle(x, y - 28, 14, 14, coreColor);
        crystal.setRotation(Math.PI / 4);
        crystal.setStrokeStyle(2, strokeColor);

        const halo = this.scene.add.circle(x, y - 28, 28, strokeColor, isActive ? 0.24 : 0.1);
        halo.setDepth(-2);

        this.scene.tweens.add({
            targets: crystal,
            y: y - 34,
            yoyo: true,
            repeat: -1,
            duration: 1400,
            ease: 'Sine.easeInOut'
        });

        this.decorations.push(crystal, halo);

        this.scene.physics.add.existing(monolith, true);
        monolith.crystal = crystal;
        monolith.halo = halo;
        monolith.spawnX = x;
        monolith.spawnY = y - 16;

        this.checkpoints.add(monolith);
    }

    handleCheckpointOverlap(player, checkpoint) {
        const alreadyActiveHere =
            this.checkpointData.activated &&
            this.checkpointData.roomId === this.currentRoomId &&
            this.checkpointData.x === checkpoint.spawnX;

        if (this.player.hp < PLAYER_MAX_HP) {
            this.player.hp = PLAYER_MAX_HP;
            if (this.scene.updateHUD) {
                this.scene.updateHUD();
            }
        }

        if (alreadyActiveHere) return;

        this.checkpointData = {
            roomId: this.currentRoomId,
            x: checkpoint.spawnX,
            y: checkpoint.spawnY,
            activated: true
        };

        checkpoint.setStrokeStyle(3, 0xfbbf24);
        if (checkpoint.crystal) {
            checkpoint.crystal.setFillStyle(0xfef08a);
            checkpoint.crystal.setStrokeStyle(2, 0xfbbf24);
        }
        if (checkpoint.halo) {
            checkpoint.halo.setFillStyle(0xfbbf24, 0.28);
        }

        const ring = this.scene.add.circle(checkpoint.x, checkpoint.y - 28, 14);
        ring.setStrokeStyle(3, 0xfbbf24);

        this.scene.tweens.add({
            targets: ring,
            scaleX: 3.6,
            scaleY: 3.6,
            alpha: 0,
            duration: 480,
            onComplete: () => ring.destroy()
        });

        if (this.scene.showNotification) {
            this.scene.showNotification('PIEDRA DE RESONANCIA DESPERTADA');
        }
    }

    handleDoorOverlap(player, door) {
        if (this.isTransitioning) return;

        if (door.isSealed) {
            if (this.scene.showNotification) {
                this.scene.showNotification('EL CANTO SELLA EL PASO — PURGA AL GUARDIÁN');
            }
            return;
        }

        if (door.targetRoom === 'VICTORY') {
            this.scene.scene.start('ResultScene', { victory: true });
            return;
        }

        this.loadRoom(door.targetRoom, door.targetX, door.targetY);
    }

    respawnAtCheckpoint() {
        this.player.hp = PLAYER_MAX_HP;
        if (this.player.resetCombatState) {
            this.player.resetCombatState();
        }
        this.loadRoom(
            this.checkpointData.roomId,
            this.checkpointData.x,
            this.checkpointData.y
        );
        if (this.scene.updateHUD) {
            this.scene.updateHUD();
        }
        if (this.scene.showNotification) {
            this.scene.showNotification('EL ECO TE DEVUELVE AL ALTAR DE LUZ');
        }
    }
}