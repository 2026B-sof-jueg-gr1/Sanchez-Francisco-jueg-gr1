// src/scenes/LevelScene.js
import { GAME_WIDTH, GAME_HEIGHT, PLAYER_MAX_HP } from '../constants.js';
import { Player } from '../entities/Player.js';
import { RoomManager } from '../systems/RoomManager.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { SoundManager } from '../systems/SoundManager.js';
import { VFXManager } from '../systems/VFXManager.js';

export class LevelScene extends Phaser.Scene {
    constructor() {
        super('LevelScene');
    }

    create() {
        this.isPaused = false;
        this.lastNotificationTime = 0;

        // Fondo abisal violeta/carbón profundo
        this.cameras.main.setBackgroundColor('#090612');

        this.soundManager = new SoundManager(this);
        this.vfxManager = new VFXManager(this);

        this.player = new Player(this, 120, 440);
        this.combatSystem = new CombatSystem(this, this.player);
        this.roomManager = new RoomManager(this, this.player, this.combatSystem);

        this.createHUD();
        this.createPauseOverlay();

        this.roomManager.loadRoom(1, 120, 440);

        this.cameras.main.startFollow(this.player, true, 0.12, 0.12);

        this.escKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
        this.rKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.R);
    }

    generateSkullTextures() {
        if (!this.textures.exists('soul_skull_active')) {
            const gfx = this.make.graphics({ x: 0, y: 0, add: false });
            // Cráneo rúnico intacto (24x26)
            gfx.fillStyle(0xf0f6fc, 1);
            gfx.fillCircle(12, 10, 9);
            gfx.fillRect(7, 14, 10, 8);
            // Ojos encendidos (naranja calabaza y cian espectral)
            gfx.fillStyle(0xff7b00, 1);
            gfx.fillCircle(9, 10, 2.5);
            gfx.fillStyle(0x22d3ee, 1);
            gfx.fillCircle(15, 10, 2.5);
            // Ranuras de dientes
            gfx.fillStyle(0x090612, 1);
            gfx.fillRect(9, 18, 2, 4);
            gfx.fillRect(13, 18, 2, 4);
            gfx.generateTexture('soul_skull_active', 24, 26);
            gfx.destroy();
        }

        if (!this.textures.exists('soul_skull_empty')) {
            const gfx = this.make.graphics({ x: 0, y: 0, add: false });
            // Cráneo apagado y agrietado
            gfx.fillStyle(0x271c36, 1);
            gfx.fillCircle(12, 10, 9);
            gfx.fillRect(7, 14, 10, 8);
            gfx.fillStyle(0x090612, 1);
            gfx.fillCircle(9, 10, 2.5);
            gfx.fillCircle(15, 10, 2.5);
            gfx.generateTexture('soul_skull_empty', 24, 26);
            gfx.destroy();
        }
    }

    createHUD() {
        this.generateSkullTextures();
        this.hudPips = [];

        const hudBg = this.add.rectangle(16, 14, 168, 42, 0x120b1f, 0.9)
            .setOrigin(0, 0)
            .setScrollFactor(0)
            .setDepth(100);
        hudBg.setStrokeStyle(2, 0x6b21a8);

        // 4 Fragmentos de Alma / Calaveras Rúnicas
        for (let i = 0; i < PLAYER_MAX_HP; i++) {
            const skull = this.add.image(40 + i * 36, 35, 'soul_skull_active')
                .setScrollFactor(0)
                .setDepth(101);
            this.hudPips.push(skull);
        }

        this.roomTitleText = this.add.text(16, 62, '', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#ff7b00',
            backgroundColor: '#120b1f',
            padding: { x: 6, y: 4 }
        }).setScrollFactor(0).setDepth(100);

        this.debugText = this.add.text(16, 88, '', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#a855f7',
            backgroundColor: '#120b1f',
            padding: { x: 6, y: 3 }
        }).setScrollFactor(0).setDepth(100);

        this.notificationText = this.add.text(GAME_WIDTH / 2, 72, '', {
            fontFamily: 'monospace',
            fontSize: '16px',
            color: '#f0f6fc',
            backgroundColor: '#2a0f2d',
            padding: { x: 14, y: 7 }
        }).setOrigin(0.5).setScrollFactor(0).setDepth(105).setAlpha(0);

        this.updateHUD();
    }

    updateHUD() {
        for (let i = 0; i < PLAYER_MAX_HP; i++) {
            if (i < this.player.hp) {
                this.hudPips[i].setTexture('soul_skull_active');
                this.hudPips[i].setAlpha(1);
            } else {
                this.hudPips[i].setTexture('soul_skull_empty');
                this.hudPips[i].setAlpha(0.55);
            }
        }
    }

    onRoomChanged(roomId, roomName) {
        if (this.roomTitleText) {
            this.roomTitleText.setText(roomName);
        }
        if (this.vfxManager && this.physics.world.bounds) {
            this.vfxManager.spawnRoomAmbientParticles(this.physics.world.bounds.width);
        }
    }

    showNotification(message) {
        if (this.time.now - this.lastNotificationTime < 800) return;
        this.lastNotificationTime = this.time.now;

        this.notificationText.setText(message);
        this.notificationText.setAlpha(1);

        this.tweens.killTweensOf(this.notificationText);
        this.tweens.add({
            targets: this.notificationText,
            alpha: 0,
            duration: 1400,
            delay: 600
        });
    }

    createPauseOverlay() {
        this.pauseContainer = this.add.container(0, 0)
            .setScrollFactor(0)
            .setDepth(200)
            .setVisible(false);

        const overlay = this.add.rectangle(
            GAME_WIDTH / 2,
            GAME_HEIGHT / 2,
            GAME_WIDTH,
            GAME_HEIGHT,
            0x090612,
            0.84
        );

        const box = this.add.rectangle(
            GAME_WIDTH / 2,
            GAME_HEIGHT / 2,
            440,
            190,
            0x160d26
        );
        box.setStrokeStyle(2, 0xff7b00);

        const title = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 42, 'VÍNCULO ASTRAL EN PAUSA', {
            fontFamily: 'monospace',
            fontSize: '24px',
            color: '#ff7b00'
        }).setOrigin(0.5);

        const instructions = this.add.text(
            GAME_WIDTH / 2,
            GAME_HEIGHT / 2 + 25,
            'J: Espada / Riposte | K: Parry | SHIFT/L: Dash Abisal\nESC: Continuar | R: Altar Checkpoint',
            {
                fontFamily: 'monospace',
                fontSize: '14px',
                color: '#22d3ee',
                align: 'center',
                lineSpacing: 8
            }
        ).setOrigin(0.5);

        this.pauseContainer.add([overlay, box, title, instructions]);
    }

    togglePause() {
        this.isPaused = !this.isPaused;

        if (this.isPaused) {
            this.physics.world.pause();
            this.time.paused = true;
            this.pauseContainer.setVisible(true);
        } else {
            this.physics.world.resume();
            this.time.paused = false;
            this.pauseContainer.setVisible(false);
        }
    }

    update(time, delta) {
        if (Phaser.Input.Keyboard.JustDown(this.escKey)) {
            this.togglePause();
        }

        if (this.isPaused) {
            if (Phaser.Input.Keyboard.JustDown(this.rKey)) {
                this.togglePause();
                this.roomManager.respawnAtCheckpoint();
            }
            return;
        }

        this.player.update(time, delta);
        this.combatSystem.update(time);
        if (this.vfxManager) {
            this.vfxManager.update(time, delta);
        }

        if (this.player.y > GAME_HEIGHT + 45) {
            this.roomManager.respawnAtCheckpoint();
            return;
        }

        const cpRoom = this.roomManager.checkpointData.roomId;
        const cpStatus = this.roomManager.checkpointData.activated ? `ALTAR SALA ${cpRoom}` : 'DESPERTAR';
        this.debugText.setText(
            `STATE: ${this.player.state.toUpperCase()} | ALMAS: ${this.player.hp}/${PLAYER_MAX_HP} | ${cpStatus}`
        );
    }
}