// game.js
import { GAME_WIDTH, GAME_HEIGHT } from './src/constants.js';
import { LevelScene } from './src/scenes/LevelScene.js';

class MenuScene extends Phaser.Scene {
    constructor() {
        super('MenuScene');
    }

    create() {
        this.cameras.main.setBackgroundColor('#090612');
        this.bgGfx = this.add.graphics();

        const frame = this.add.rectangle(
            GAME_WIDTH / 2,
            GAME_HEIGHT / 2 + 25,
            600,
            270,
            0x140b24,
            0.9
        );
        frame.setStrokeStyle(2, 0xff7b00);

        this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 48, 'WHITE SHARD: ELDRITCH DREDGE', {
            fontFamily: 'monospace',
            fontSize: '30px',
            color: '#f0f6fc'
        }).setOrigin(0.5);

        this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 14, '— TEMPLO ABISAL DE HALLOWEEN —', {
            fontFamily: 'monospace',
            fontSize: '14px',
            color: '#ff7b00'
        }).setOrigin(0.5);

        this.add.text(
            GAME_WIDTH / 2,
            GAME_HEIGHT / 2 + 40,
            'A/D o Flechas: Mover | W/Espacio: Saltar | SHIFT/L: Dash Abisal\nJ: Espada / Riposte Letal | K: Parry Frontal | ESC: Pausa',
            {
                fontFamily: 'monospace',
                fontSize: '14px',
                color: '#cbd5e1',
                align: 'center',
                lineSpacing: 8
            }
        ).setOrigin(0.5);

        const startText = this.add.text(
            GAME_WIDTH / 2,
            GAME_HEIGHT / 2 + 112,
            'Presiona ENTER para adentrarte en el vacío',
            {
                fontFamily: 'monospace',
                fontSize: '17px',
                color: '#22d3ee'
            }
        ).setOrigin(0.5);

        this.tweens.add({
            targets: startText,
            alpha: 0.35,
            yoyo: true,
            repeat: -1,
            duration: 700
        });

        this.input.keyboard.once('keydown-ENTER', () => {
            this.scene.start('LevelScene');
        });
    }

    update(time) {
        if (!this.bgGfx) return;
        this.bgGfx.clear();

        const cx = GAME_WIDTH / 2;
        const cy = 92;

        // Ojo Cósmico y tentáculos ondulando en el menú principal
        this.bgGfx.fillStyle(0xe11d48, 0.18);
        this.bgGfx.fillCircle(cx, cy, 62 + Math.sin(time * 0.004) * 6);
        this.bgGfx.fillStyle(0xff6b00, 0.85);
        this.bgGfx.fillEllipse(cx, cy, 84, 44);
        this.bgGfx.fillStyle(0x090612, 1);
        this.bgGfx.fillEllipse(cx + Math.sin(time * 0.002) * 8, cy, 14, 40);

        for (let i = 0; i < 6; i++) {
            const side = i < 3 ? -1 : 1;
            const bx = cx + side * (160 + (i % 3) * 70);
            const wave = Math.sin(time * 0.004 + i) * 24;
            this.bgGfx.lineStyle(5, 0x2e1035, 0.8);
            this.bgGfx.beginPath();
            this.bgGfx.moveTo(bx, GAME_HEIGHT);
            this.bgGfx.lineTo(bx + wave, GAME_HEIGHT - 120);
            this.bgGfx.lineTo(bx - wave * 0.6, GAME_HEIGHT - 220);
            this.bgGfx.strokePath();
        }
    }
}

class ResultScene extends Phaser.Scene {
    constructor() {
        super('ResultScene');
    }

    create(data) {
        this.cameras.main.setBackgroundColor('#090612');
        const isVictory = data && data.victory !== false;

        const panel = this.add.rectangle(
            GAME_WIDTH / 2,
            GAME_HEIGHT / 2,
            610,
            270,
            0x140b24
        );
        panel.setStrokeStyle(3, isVictory ? 0x22d3ee : 0xe11d48);

        this.add.text(
            GAME_WIDTH / 2,
            GAME_HEIGHT / 2 - 55,
            isVictory ? '¡EL OJO ABISAL HA SIDO SELLADO!' : 'CONSUMIDO POR EL VACÍO',
            {
                fontFamily: 'monospace',
                fontSize: '28px',
                color: '#ff7b00'
            }
        ).setOrigin(0.5);

        this.add.text(
            GAME_WIDTH / 2,
            GAME_HEIGHT / 2 + 8,
            isVictory
                ? 'Dominaste el Parry ritual y purgaste al Shard Keeper.'
                : 'Observa el presagio naranja antes de ejecutar el Parry.',
            {
                fontFamily: 'monospace',
                fontSize: '16px',
                color: '#cbd5e1'
            }
        ).setOrigin(0.5);

        this.add.text(
            GAME_WIDTH / 2,
            GAME_HEIGHT / 2 + 74,
            'Presiona ENTER para renacer en el templo',
            {
                fontFamily: 'monospace',
                fontSize: '18px',
                color: '#22d3ee'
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