// game.js
import { GAME_WIDTH, GAME_HEIGHT } from './src/constants.js';
import { LevelScene } from './src/scenes/LevelScene.js';
import { CaveEnvironment } from './src/systems/CaveEnvironment.js';

class MenuScene extends Phaser.Scene {
    constructor() {
        super('MenuScene');
    }

    create() {
        this.cameras.main.setBackgroundColor('#050811');

        // Escenario subterráneo del menú: estalactitas y hongos bioluminiscentes
        this.caveEnv = new CaveEnvironment(this);
        this.caveEnv.buildCaveBackdrop(GAME_WIDTH, 0x22d3ee);
        this.caveEnv.createCaveRockArch(GAME_WIDTH / 2, 270, 560, 520, 1);
        this.caveEnv.createGlowingVine(160, 110, 0x22d3ee);
        this.caveEnv.createGlowingVine(800, 125, 0x2dd4bf);
        this.caveEnv.createMushroomCluster(120, GAME_HEIGHT - 12, 'cyan', 1.35);
        this.caveEnv.createMushroomCluster(285, GAME_HEIGHT - 12, 'indigo', 0.95);
        this.caveEnv.createMushroomCluster(685, GAME_HEIGHT - 12, 'emerald', 1.0);
        this.caveEnv.createMushroomCluster(835, GAME_HEIGHT - 12, 'amber', 1.25);

        // Luciérnagas animadas en el menú principal
        this.menuFireflies = [];
        for (let i = 0; i < 20; i++) {
            const x = Phaser.Math.Between(50, GAME_WIDTH - 50);
            const y = Phaser.Math.Between(60, GAME_HEIGHT - 60);
            const isWarm = i % 3 !== 0;
            const halo = this.add.circle(x, y, 11, isWarm ? 0xfbbf24 : 0x22d3ee, 0.2);
            const core = this.add.circle(x, y, 2.4, isWarm ? 0xfef08a : 0xa5f3fc, 0.95);
            this.menuFireflies.push({
                core,
                halo,
                vx: Phaser.Math.FloatBetween(-14, 14),
                vy: Phaser.Math.FloatBetween(-9, 9),
                phase: Phaser.Math.FloatBetween(0, Math.PI * 2)
            });
        }

        // Panel central limpio sin obstruir las luciérnagas
        const frame = this.add.rectangle(
            GAME_WIDTH / 2,
            GAME_HEIGHT / 2 + 12,
            620,
            290,
            0x08111f,
            0.84
        );
        frame.setStrokeStyle(2, 0x2dd4bf, 0.8);

        // Sutil esfera de luz cálida coronando el título
        this.titleOrbHalo = this.add.circle(GAME_WIDTH / 2, 108, 34, 0xfbbf24, 0.16);
        this.titleOrb = this.add.circle(GAME_WIDTH / 2, 108, 8, 0xfef08a, 0.98);

        this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 58, 'DEATH SONG', {
            fontFamily: 'monospace',
            fontSize: '40px',
            color: '#f8fafc',
            letterSpacing: 4
        }).setOrigin(0.5);

        this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 20, '— EL ÚLTIMO ECO —', {
            fontFamily: 'monospace',
            fontSize: '16px',
            color: '#fbbf24'
        }).setOrigin(0.5);

        this.add.text(
            GAME_WIDTH / 2,
            GAME_HEIGHT / 2 + 34,
            'A/D o Flechas: Mover | W/Espacio: Saltar | SHIFT/L: Dash\nJ: Espada / Riposte | K: Parry de Luz | F: Fullscreen | ESC: Pausa',
            {
                fontFamily: 'monospace',
                fontSize: '13px',
                color: '#cbd5e1',
                align: 'center',
                lineSpacing: 8
            }
        ).setOrigin(0.5);

        const startText = this.add.text(
            GAME_WIDTH / 2,
            GAME_HEIGHT / 2 + 112,
            'Presiona ENTER para descender a la cueva',
            {
                fontFamily: 'monospace',
                fontSize: '17px',
                color: '#2dd4bf'
            }
        ).setOrigin(0.5);

        this.tweens.add({
            targets: startText,
            alpha: 0.35,
            yoyo: true,
            repeat: -1,
            duration: 750
        });

        this.input.keyboard.once('keydown-ENTER', () => {
            this.scene.start('LevelScene');
        });
    }

    update(time, delta) {
        const dt = delta / 1000;

        if (this.titleOrbHalo) {
            const pulse = 0.85 + Math.sin(time * 0.004) * 0.2;
            this.titleOrbHalo.setScale(pulse);
            this.titleOrbHalo.setAlpha(0.12 + pulse * 0.08);
        }

        for (const f of this.menuFireflies) {
            f.core.x += f.vx * dt + Math.sin(time * 0.002 + f.phase) * 10 * dt;
            f.core.y += f.vy * dt + Math.cos(time * 0.002 + f.phase) * 8 * dt;

            if (f.core.x < 15) f.core.x = GAME_WIDTH - 15;
            if (f.core.x > GAME_WIDTH - 15) f.core.x = 15;
            if (f.core.y < 30) f.core.y = GAME_HEIGHT - 30;
            if (f.core.y > GAME_HEIGHT - 30) f.core.y = 30;

            f.halo.setPosition(f.core.x, f.core.y);
            const glow = 0.5 + 0.5 * Math.sin(time * 0.004 + f.phase);
            f.core.setAlpha(0.4 + glow * 0.6);
            f.halo.setAlpha(0.08 + glow * 0.18);
        }
    }
}

class ResultScene extends Phaser.Scene {
    constructor() {
        super('ResultScene');
    }

    create(data) {
        this.cameras.main.setBackgroundColor('#050811');
        const isVictory = data && data.victory !== false;

        this.caveEnv = new CaveEnvironment(this);
        this.caveEnv.buildCaveBackdrop(GAME_WIDTH, isVictory ? 0x2dd4bf : 0xe11d48);
        this.caveEnv.createMushroomCluster(140, GAME_HEIGHT - 10, isVictory ? 'amber' : 'indigo', 1.25);
        this.caveEnv.createMushroomCluster(820, GAME_HEIGHT - 10, isVictory ? 'cyan' : 'indigo', 1.25);

        const panel = this.add.rectangle(
            GAME_WIDTH / 2,
            GAME_HEIGHT / 2,
            640,
            270,
            0x08111f,
            0.88
        );
        panel.setStrokeStyle(3, isVictory ? 0xfbbf24 : 0xe11d48);

        this.add.text(
            GAME_WIDTH / 2,
            GAME_HEIGHT / 2 - 55,
            isVictory ? 'EL ÚLTIMO ECO HA SIDO LIBERADO' : 'CONSUMIDO POR EL CANTO',
            {
                fontFamily: 'monospace',
                fontSize: '26px',
                color: isVictory ? '#fbbf24' : '#e11d48'
            }
        ).setOrigin(0.5);

        this.add.text(
            GAME_WIDTH / 2,
            GAME_HEIGHT / 2 + 8,
            isVictory
                ? 'La luz del escudo silenció la corrupción en las profundidades.'
                : 'Escucha el presagio del enemigo y alza el escudo en el instante justo.',
            {
                fontFamily: 'monospace',
                fontSize: '14px',
                color: '#cbd5e1',
                align: 'center'
            }
        ).setOrigin(0.5);

        this.add.text(
            GAME_WIDTH / 2,
            GAME_HEIGHT / 2 + 76,
            'Presiona ENTER para volver a la cueva',
            {
                fontFamily: 'monospace',
                fontSize: '18px',
                color: '#2dd4bf'
            }
        ).setOrigin(0.5);

        this.input.keyboard.once('keydown-ENTER', () => {
            this.scene.start('LevelScene');
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    backgroundColor: '#050811',
    scale: {
        // Mantiene 16:9 llenando 100% de la pantalla y recortando sobrantes en otras proporciones
        mode: Phaser.Scale.ENVELOP,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        parent: 'game-container',
        width: GAME_WIDTH,
        height: GAME_HEIGHT,
        fullscreenTarget: 'game-container'
    },
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 0 },
            debug: false
        }
    },
    scene: [MenuScene, LevelScene, ResultScene]
};

const game = new Phaser.Game(config);

/**
 * Controlador unificado de Pantalla Completa (Botón HTML + Tecla F).
 * Funciona de forma nativa sobre #game-container para mantener el botón visible en Fullscreen.
 */
function setupFullscreenControls() {
    const container = document.getElementById('game-container');
    const fsBtn = document.getElementById('fullscreen-btn');
    const iconExpand = document.getElementById('fs-icon-expand');
    const iconCompress = document.getElementById('fs-icon-compress');
    const fsLabel = document.getElementById('fs-label');

    const isFullscreenActive = () =>
        Boolean(
            document.fullscreenElement ||
            document.webkitFullscreenElement ||
            game.scale.isFullscreen
        );

    const syncButtonUI = () => {
        const active = isFullscreenActive();
        if (iconExpand && iconCompress && fsLabel) {
            iconExpand.style.display = active ? 'none' : 'block';
            iconCompress.style.display = active ? 'block' : 'none';
            fsLabel.textContent = active ? 'SALIR [F]' : 'FULLSCREEN [F]';
        }
        // Forzar recálculo inmediato del modo ENVELOP al entrar/salir de pantalla completa
        if (game && game.scale) {
            game.scale.refresh();
        }
    };

    const toggleFullscreen = async () => {
        try {
            if (!isFullscreenActive()) {
                if (container && container.requestFullscreen) {
                    await container.requestFullscreen();
                } else if (container && container.webkitRequestFullscreen) {
                    container.webkitRequestFullscreen();
                } else {
                    game.scale.startFullscreen();
                }
            } else {
                if (document.exitFullscreen) {
                    await document.exitFullscreen();
                } else if (document.webkitExitFullscreen) {
                    document.webkitExitFullscreen();
                } else {
                    game.scale.stopFullscreen();
                }
            }
        } catch (err) {
            console.warn('No se pudo alternar pantalla completa:', err);
        }
    };

    if (fsBtn) {
        fsBtn.addEventListener('click', () => {
            toggleFullscreen();
            fsBtn.blur(); // Evita que Espacio/Enter vuelvan a disparar el botón HTML
        });
    }

    // Atajo global con la tecla F en cualquier escena
    window.addEventListener('keydown', (event) => {
        if (event.code === 'KeyF' && !event.repeat) {
            toggleFullscreen();
        }
    });

    document.addEventListener('fullscreenchange', syncButtonUI);
    document.addEventListener('webkitfullscreenchange', syncButtonUI);
    syncButtonUI();
}

setupFullscreenControls();