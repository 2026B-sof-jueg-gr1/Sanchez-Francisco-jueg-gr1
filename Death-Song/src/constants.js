// src/constants.js
export const GAME_WIDTH = 960;
export const GAME_HEIGHT = 540;

// Parámetros de locomoción de alta velocidad
export const RUN_SPEED = 310;
export const GRAVITY = 1150;
export const JUMP_VELOCITY = -480;
export const COYOTE_TIME = 100;
export const JUMP_BUFFER = 120;

// Paso Sombrío / Dash Abisal (Tecla SHIFT o L)
export const DASH_SPEED = 680;
export const DASH_DURATION_MS = 140;
export const DASH_COOLDOWN_MS = 550;

// Salud y daño
export const PLAYER_MAX_HP = 4;
export const DAMAGE_PER_HIT = 1;
export const RIPOSTE_DAMAGE = 2;
export const RIPOSTE_WINDOW_MS = 1500;
export const INVULNERABILITY_MS = 800;
export const HURT_LOCK_MS = 180;
export const KNOCKBACK_X = 240;
export const KNOCKBACK_Y = -190;

// Espada (Tecla J) y Riposte
export const SWORD_ACTIVE_MS = 100;
export const SWORD_COOLDOWN_MS = 210;
export const SWORD_RANGE_X = 56;
export const SWORD_RANGE_Y = 38;
export const SWORD_RIPOSTE_RANGE_X = 86;
export const SWORD_RIPOSTE_RANGE_Y = 52;

// Parry Frontal (Tecla K)
export const PARRY_ACTIVE_MS = 150;
export const PARRY_RECOVERY_MS = 250;
export const PARRY_ZONE_X = 42;
export const PARRY_ZONE_Y = 46;

// Parámetros de enemigos (GDD Sección 4.3)
export const SENTRY_HP = 2;
export const SENTRY_TELL_MS = 600;
export const SENTRY_ACTIVE_MS = 180;
export const SENTRY_RECOVERY_MS = 500;
export const SENTRY_STAGGER_MS = 700;

export const BOSS_HP = 8;
export const BOSS_TELL_MS = 650;
export const BOSS_ACTIVE_MS = 200;
export const BOSS_RECOVERY_MS = 600;
export const BOSS_STAGGER_MS = 850;
export const TENTACLE_TELL_MS = 550;
export const TENTACLE_ACTIVE_MS = 260;