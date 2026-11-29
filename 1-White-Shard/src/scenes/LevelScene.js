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

        // Fondo subterráneo azul abisal oscuro
        this.cameras.main.setBackgroundColor('#050811');

        this.soundManager = new SoundManager(this);
        this.vfxManager = new VFXManager(this);

        this.player = new Player(this, 120, 440);
        this.combatSystem = new CombatSystem(this, this.player);
        this.roomManager = new RoomManager(this, this.player, this.combatSystem);

        this.createHUD();
        this.createPauseOverlay();
        this.updateSafeAreaLayout();

        // Recalcular área segura del HUD cuando cambie el tamaño de pantalla o Fullscreen (ENVELOP)
        this.onResizeHandler = () => this.updateSafeAreaLayout();
        this.scale.on('resize', this.onResizeHandler);
        window.addEventListener('resize', this.onResizeHandler);

        this.events.once('shutdown', () => {
            this.scale.off('resize', this.onResizeHandler);
            window.removeEventListener('resize', this.onResizeHandler);
        });

        this.roomManager.loadRoom(1, 120, 440);

        this.cameras.main.startFollow(this.player, true, 0.12, 0.12);

        this.escKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
        this.rKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.R);
    }

    /**
     * Calcula el recorte visible del modo ENVELOP en pantallas no 16:9
     * para que el HUD permanezca siempre dentro del área visible.
     */
    updateSafeAreaLayout() {
        const winW = window.innerWidth || GAME_WIDTH;
        const winH = window.innerHeight || GAME_HEIGHT;
        const scale = Math.max(winW / GAME_WIDTH, winH / GAME_HEIGHT);

        const dispW = GAME_WIDTH * scale;
        const dispH = GAME_HEIGHT * scale;

        const cropX = Math.max(0, (dispW - winW) / 2 / scale);
        const cropY = Math.max(0, (dispH - winH) / 2 / scale);

        if (this.hudContainer) {
            this.hudContainer.setPosition(cropX, cropY);
        }
        if (this.notificationText) {
            this.notificationText.setPosition(GAME_WIDTH / 2, cropY + 62);
        }
    }

    generateEchoShardTextures() {
        if (!this.textures.exists('echo_shard_active')) {
            const gfx = this.make.graphics({ x: 0, y: 0, add: false });
            // Fragmento de Eco luminoso intacto (24x28)
            gfx.fillStyle(0x22d3ee, 0.25);
            gfx.fillCircle(12, 14, 11);
            gfx.fillStyle(0x2dd4bf, 1);
            gfx.fillTriangle(12, 2, 20, 14, 12, 26);
            gfx.fillStyle(0xfef08a, 1);
            gfx.fillTriangle(12, 2, 4, 14, 12, 26);
            gfx.fillStyle(0xffffff, 0.9);
            gfx.fillCircle(12, 13, 2.5);
            gfx.generateTexture('echo_shard_active', 24, 28);
            gfx.destroy();
        }

        if (!this.textures.exists('echo_shard_empty')) {
            const gfx = this.make.graphics({ x: 0, y: 0, add: false });
            // Fragmento de Eco apagado
            gfx.fillStyle(0x1e293b, 0.9);
            gfx.fillTriangle(12, 3, 19, 14, 12, 25);
            gfx.fillTriangle(12, 3, 5, 14, 12, 25);
            gfx.lineStyle(1.5, 0x334155, 0.9);
            gfx.strokeTriangle(12, 3, 19, 14, 12, 25);
            gfx.generateTexture('echo_shard_empty', 24, 28);
            gfx.destroy();
        }
    }

    createHUD() {
        this.generateEchoShardTextures();
        this.hudPips = [];

        this.hudContainer = this.add.container(0, 0)
            .setScrollFactor(0)
            .setDepth(100);

        const hudBg = this.add.rectangle(16, 14, 168, 42, 0x091322, 0.85)
            .setOrigin(0, 0);
        hudBg.setStrokeStyle(2, 0x2dd4bf, 0.65);
        this.hudContainer.add(hudBg);

        // 4 Fragmentos de Eco (Salud de Koda)
        for (let i = 0; i < PLAYER_MAX_HP; i++) {
            const shard = this.add.image(40 + i * 36, 35, 'echo_shard_active');
            this.hudPips.push(shard);
            this.hudContainer.add(shard);
        }

        this.roomTitleText = this.add.text(16, 62, '', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#fbbf24',
            backgroundColor: '#091322',
            padding: { x: 6, y: 4 }
        });
        this.hudContainer.add(this.roomTitleText);

        this.debugText = this.add.text(16, 88, '', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#2dd4bf',
            backgroundColor: '#091322',
            padding: { x: 6, y: 3 }
        });
        this.hudContainer.add(this.debugText);

        this.notificationText = this.add.text(GAME_WIDTH / 2, 62, '', {
            fontFamily: 'monospace',
            fontSize: '15px',
            color: '#fef08a',
            backgroundColor: '#0c1b2e',
            padding: { x: 14, y: 7 }
        }).setOrigin(0.5).setScrollFactor(0).setDepth(105).setAlpha(0);

        this.updateHUD();
    }

    updateHUD() {
        for (let i = 0; i < PLAYER_MAX_HP; i++) {
            if (i < this.player.hp) {
                this.hudPips[i].setTexture('echo_shard_active');
                this.hudPips[i].setAlpha(1);
            } else {
                this.hudPips[i].setTexture('echo_shard_empty');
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
            0x050811,
            0.84
        );

        const box = this.add.rectangle(
            GAME_WIDTH / 2,
            GAME_HEIGHT / 2,
            490,
            205,
            0x0b1626
        );
        box.setStrokeStyle(2, 0x2dd4bf);

        const title = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 48, 'ECO EN SILENCIO (PAUSA)', {
            fontFamily: 'monospace',
            fontSize: '23px',
            color: '#fbbf24'
        }).setOrigin(0.5);

        const instructions = this.add.text(
            GAME_WIDTH / 2,
            GAME_HEIGHT / 2 + 24,
            'J: Espada / Riposte | K: Parry de Luz | SHIFT/L: Dash\nF: Pantalla Completa | ESC: Continuar | R: Volver al Altar',
            {
                fontFamily: 'monospace',
                fontSize: '13px',
                color: '#a5f3fc',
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
        const cpStatus = this.roomManager.checkpointData.activated ? `ALTAR SALA ${cpRoom}` : 'UMBRAL';
        this.debugText.setText(
            `ESTADO: ${this.player.state.toUpperCase()} | ECOS: ${this.player.hp}/${PLAYER_MAX_HP} | ${cpStatus}`
        );
    }
}