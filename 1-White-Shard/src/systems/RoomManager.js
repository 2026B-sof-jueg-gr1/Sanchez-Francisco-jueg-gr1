// src/systems/RoomManager.js
import { GAME_WIDTH, GAME_HEIGHT, PLAYER_MAX_HP } from '../constants.js';
import { Sentry } from '../entities/Sentry.js';
import { ShardKeeper } from '../entities/ShardKeeper.js';

export const ROOM_NAMES = {
    1: 'SALA 1: NAVE DEL DESPERTAR ABISAL',
    2: 'SALA 2: GALERÍA DEL VIGÍA CORRUPTO',
    3: 'SALA 3: ALTAR DEL OJO CARMESÍ'
};

export class RoomManager {
    constructor(scene, player, combatSystem = null) {
        this.scene = scene;
        this.player = player;
        this.combatSystem = combatSystem;
        this.currentRoomId = 1;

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

        // Cielo estelar abisal y Luna de Sangre / Ojo Cósmico común al templo a la deriva
        this.createCosmicBloodMoonBackdrop();

        if (roomId === 1) {
            roomWidth = 1280;
            this.buildRoom1(roomWidth);
        } else if (roomId === 2) {
            roomWidth = 1440;
            this.buildRoom2(roomWidth);
        } else if (roomId === 3) {
            roomWidth = 1080;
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

        this.decorations.forEach((obj) => obj.destroy());
        this.decorations = [];
        this.exitDoorRoom3 = null;
    }

    createCosmicBloodMoonBackdrop() {
        const bgGfx = this.scene.add.graphics();
        bgGfx.setScrollFactor(0.12);
        bgGfx.setDepth(-20);

        const moonX = 720;
        const moonY = 145;

        // Halo carmesí y naranja calabaza en el vacío espacial
        bgGfx.fillStyle(0xe11d48, 0.12);
        bgGfx.fillCircle(moonX, moonY, 125);
        bgGfx.fillStyle(0xff6b00, 0.18);
        bgGfx.fillCircle(moonX, moonY, 92);

        // Disco de la Luna de Sangre / Ojo Cósmico Abisal
        bgGfx.fillStyle(0x9f1239, 0.9);
        bgGfx.fillCircle(moonX, moonY, 68);
        bgGfx.fillStyle(0xff6b00, 0.85);
        bgGfx.fillEllipse(moonX, moonY, 96, 56);

        // Pupila vertical reptiliana del Ojo Cósmico observando el templo
        bgGfx.fillStyle(0x07040a, 0.96);
        bgGfx.fillEllipse(moonX, moonY, 18, 62);
        bgGfx.lineStyle(2, 0xfacc15, 0.7);
        bgGfx.strokeEllipse(moonX, moonY, 20, 62);

        this.decorations.push(bgGfx);
    }

    buildRoom1(roomWidth) {
        // Arcos góticos en ruinas y faroles colgantes de Halloween
        this.createGothicArch(220, 290, 120, 440, 0.82);
        this.createGothicArch(640, 260, 140, 480, 0.82);
        this.createGothicArch(1050, 290, 120, 440, 0.82);

        this.createHangingLantern(220, 95, 0xff7b00);
        this.createHangingLantern(640, 75, 0xa855f7);
        this.createHangingLantern(1050, 95, 0xff7b00);

        // Suelo izquierdo y derecho con foso intermedio
        this.createPlatform(280, 520, 560, 40, 0x1b1429);
        this.createPlatform(1010, 520, 540, 40, 0x1b1429);

        // 3 plataformas góticas escalonadas
        this.createPlatform(340, 420, 160, 20, 0x2b1d3d);
        this.createPlatform(650, 350, 180, 20, 0x2b1d3d);
        this.createPlatform(940, 280, 160, 20, 0x2b1d3d);

        // Portal hacia Sala 2
        this.createDoor(roomWidth - 36, 460, 2, 80, 450, false);
    }

    buildRoom2(roomWidth) {
        this.createGothicArch(280, 280, 130, 460, 0.85);
        this.createGothicArch(750, 250, 160, 500, 0.85);
        this.createGothicArch(1200, 280, 130, 460, 0.85);

        this.createHangingLantern(280, 88, 0xff7b00);
        this.createHangingLantern(750, 68, 0xe11d48);
        this.createHangingLantern(1180, 88, 0x22d3ee);

        // Suelo de entrada y plataforma de retirada
        this.createPlatform(210, 520, 420, 40, 0x1b1429);
        this.createPlatform(260, 390, 150, 20, 0x2b1d3d);

        // Plataforma central del Sentry
        this.createPlatform(750, 470, 460, 30, 0x2b1d3d);

        const sentry = new Sentry(this.scene, 760, 420, 560, 940);
        this.enemiesGroup.add(sentry);
        sentry.body.setGravityY(900);
        if (this.combatSystem) {
            this.combatSystem.registerEnemy(sentry);
        }

        // Suelo derecho del Altar Checkpoint
        this.createPlatform(1260, 520, 360, 40, 0x1b1429);

        // Altar de Calabaza / Reliquia Eldritch (Checkpoint)
        this.createCheckpoint(1180, 468);

        this.createDoor(36, 460, 1, 1180, 450, false);
        this.createDoor(roomWidth - 36, 460, 3, 90, 450, false);
    }

    buildRoom3(roomWidth) {
        for (let x = 160; x < roomWidth; x += 220) {
            this.createGothicArch(x, 260, 110, 520, 0.9);
            this.createHangingLantern(x, 70, x % 440 === 160 ? 0xff6b00 : 0xe11d48);
        }

        // Arena del Altar
        this.createPlatform(roomWidth / 2, 520, roomWidth, 40, 0x1b1429);
        this.createPlatform(12, 260, 24, 520, 0x1b1429);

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
                        this.scene.showNotification('¡ABERRACIÓN ABISAL PURGADA! PORTAL ABIERTO');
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
        rect.setStrokeStyle(2, 0x4c1d95);
        this.scene.physics.add.existing(rect, true);
        this.platforms.add(rect);

        // Detalle gótico superior con espinas y runas
        const trim = this.scene.add.graphics();
        trim.setDepth(2);
        trim.lineStyle(2, 0xff7b00, 0.35);
        trim.strokeRect(x - width / 2 + 2, y - height / 2 + 2, width - 4, 4);
        this.decorations.push(trim);

        return rect;
    }

    createGothicArch(x, y, width, height, scrollFactor) {
        const gfx = this.scene.add.graphics();
        gfx.setScrollFactor(scrollFactor);
        gfx.setDepth(-12);

        const left = x - width / 2;
        const right = x + width / 2;
        const top = y - height / 2;
        const bottom = y + height / 2;

        // Columnas góticas oscuras
        gfx.fillStyle(0x110b1c, 0.9);
        gfx.fillRect(left, top + 60, 20, height - 60);
        gfx.fillRect(right - 20, top + 60, 20, height - 60);

        // Arco apuntado superior con espinas
        gfx.lineStyle(4, 0x2a1842, 0.95);
        gfx.beginPath();
        gfx.moveTo(left + 10, top + 65);
        gfx.lineTo(x, top);
        gfx.lineTo(right - 10, top + 65);
        gfx.strokePath();

        // Rosetón / símbolo ocular en la cúspide del arco
        gfx.strokeCircle(x, top + 38, 12);
        gfx.fillStyle(0xff6b00, 0.25);
        gfx.fillCircle(x, top + 38, 5);

        this.decorations.push(gfx);
        return gfx;
    }

    createHangingLantern(x, y, flameColor) {
        const chain = this.scene.add.rectangle(x, y / 2, 2, y, 0x3b2754);
        chain.setDepth(-8);

        const cage = this.scene.add.rectangle(x, y, 16, 22, 0x0d0814);
        cage.setStrokeStyle(2, 0x6b21a8);
        cage.setDepth(-7);

        // Fuego fatuo parpadeante de Halloween
        const flame = this.scene.add.circle(x, y + 1, 5, flameColor, 0.95);
        flame.setDepth(-6);

        const glow = this.scene.add.circle(x, y + 1, 22, flameColor, 0.16);
        glow.setDepth(-9);

        this.scene.tweens.add({
            targets: [flame, glow],
            scaleX: 1.28,
            scaleY: 0.85,
            alpha: 0.65,
            yoyo: true,
            repeat: -1,
            duration: Phaser.Math.Between(240, 420)
        });

        this.decorations.push(chain, cage, flame, glow);
    }

    createDoor(x, y, targetRoom, targetX, targetY, isSealed) {
        const fillColor = isSealed ? 0x2b0918 : 0x0f172a;
        const strokeColor = isSealed ? 0xe11d48 : 0x22d3ee;

        const door = this.scene.add.rectangle(x, y, 38, 82, fillColor);
        door.setStrokeStyle(3, strokeColor);

        const innerLine = this.scene.add.ellipse(x, y, 16, 58, strokeColor, 0.75);
        this.decorations.push(innerLine);

        this.scene.physics.add.existing(door, true);
        door.targetRoom = targetRoom;
        door.targetX = targetX;
        door.targetY = targetY;
        door.isSealed = isSealed;
        door.innerLine = innerLine;

        this.doors.add(door);
        return door;
    }

    unsealRoom3Exit() {
        this.isRoom3ExitSealed = false;
        if (this.exitDoorRoom3) {
            this.exitDoorRoom3.isSealed = false;
            this.exitDoorRoom3.setFillStyle(0x0f172a);
            this.exitDoorRoom3.setStrokeStyle(3, 0x22d3ee);
            if (this.exitDoorRoom3.innerLine) {
                this.exitDoorRoom3.innerLine.setFillStyle(0x22d3ee, 0.85);
            }
        }
    }

    createCheckpoint(x, y) {
        const isActive =
            this.checkpointData.activated &&
            this.checkpointData.roomId === this.currentRoomId;

        const strokeColor = isActive ? 0x22d3ee : 0xff7b00;
        const eyeColor = isActive ? 0x22d3ee : 0xff6b00;

        // Pedestal del Altar Eldritch
        const obelisk = this.scene.add.rectangle(x, y + 6, 28, 52, 0x160d24);
        obelisk.setStrokeStyle(2, strokeColor);

        // Reliquia de Calabaza / Cráneo Rúnico de Halloween sobre el altar
        const pumpkinRelic = this.scene.add.ellipse(x, y - 22, 26, 20, 0x2a1215);
        pumpkinRelic.setStrokeStyle(2, strokeColor);

        // Ojos triangulares brillantes de la reliquia
        const relicGfx = this.scene.add.graphics();
        const drawRelicFace = (color) => {
            relicGfx.clear();
            relicGfx.fillStyle(color, 1);
            relicGfx.fillTriangle(x - 7, y - 22, x - 4, y - 27, x - 2, y - 22);
            relicGfx.fillTriangle(x + 2, y - 22, x + 4, y - 27, x + 7, y - 22);
            relicGfx.fillRect(x - 5, y - 18, 10, 2);
        };
        drawRelicFace(eyeColor);

        this.decorations.push(pumpkinRelic, relicGfx);

        this.scene.physics.add.existing(obelisk, true);
        obelisk.pumpkinRelic = pumpkinRelic;
        obelisk.drawRelicFace = drawRelicFace;
        obelisk.spawnX = x;
        obelisk.spawnY = y - 16;

        this.checkpoints.add(obelisk);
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

        checkpoint.setStrokeStyle(3, 0x22d3ee);
        if (checkpoint.pumpkinRelic) {
            checkpoint.pumpkinRelic.setStrokeStyle(2, 0x22d3ee);
        }
        if (checkpoint.drawRelicFace) {
            checkpoint.drawRelicFace(0x22d3ee);
        }

        const ring = this.scene.add.circle(checkpoint.x, checkpoint.y - 22, 14);
        ring.setStrokeStyle(3, 0x22d3ee);

        this.scene.tweens.add({
            targets: ring,
            scaleX: 3.5,
            scaleY: 3.5,
            alpha: 0,
            duration: 450,
            onComplete: () => ring.destroy()
        });

        if (this.scene.showNotification) {
            this.scene.showNotification('ALTAR ELDRITCH CONSAGRADO');
        }
    }

    handleDoorOverlap(player, door) {
        if (this.isTransitioning) return;

        if (door.isSealed) {
            if (this.scene.showNotification) {
                this.scene.showNotification('SELLO ABISAL ACTIVO - DERROTA AL SHARD KEEPER');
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
            this.scene.showNotification('ALMA RESTAURADA EN EL ALTAR');
        }
    }
}