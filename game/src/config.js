// Neon Sunset GP: shared tuning constants for the whole game.
export const VIEW = { width: 1280, height: 720 };
export const SEGMENT_LENGTH = 200;          // world units per road segment
export const RUMBLE_LENGTH = 3;             // segments per rumble-strip colour swap
export const ROAD_WIDTH = 2100;             // half-width of the tarmac in world units
export const LANES = 3;
export const DRAW_DISTANCE = 170;           // segments rendered ahead of the camera
export const CAMERA_HEIGHT = 1150;
export const CAMERA_DEPTH = 0.84;           // 1 / tan(fov/2), tuned for a wide view
export const PLAYER_Z = CAMERA_HEIGHT * CAMERA_DEPTH;
export const MAX_SPEED = SEGMENT_LENGTH * 62;
export const ACCEL = MAX_SPEED / 4.2;
export const BRAKE = -MAX_SPEED * 0.85;
export const DECEL = -MAX_SPEED / 6;
export const OFFROAD_DECEL = -MAX_SPEED / 1.1;
export const OFFROAD_LIMIT = MAX_SPEED / 4;
export const CENTRIFUGAL = 0.31;
export const TOTAL_LAPS = 3;
export const RACER_COUNT = 8;
export const COUNTDOWN_SECONDS = 3.2;

export const RACER_NAMES = [
  'You', 'Vega', 'Orion', 'Lyra', 'Nova', 'Atlas', 'Comet', 'Rhea',
];
export const RACER_COLORS = [
  { body: '#ff2e88', dark: '#b30f5c', helmet: '#ffd166', suit: '#2b2d8f' },
  { body: '#06d6a0', dark: '#04936e', helmet: '#ffffff', suit: '#073b4c' },
  { body: '#118ab2', dark: '#0b5d78', helmet: '#ffd166', suit: '#5a189a' },
  { body: '#ffd166', dark: '#d9a521', helmet: '#ef476f', suit: '#073b4c' },
  { body: '#9b5de5', dark: '#6d34b8', helmet: '#00f5d4', suit: '#240046' },
  { body: '#f15bb5', dark: '#c22c8d', helmet: '#fee440', suit: '#3a0ca3' },
  { body: '#00bbf9', dark: '#0077b6', helmet: '#ffffff', suit: '#9d0208' },
  { body: '#80ed99', dark: '#38b000', helmet: '#ff8500', suit: '#22577a' },
];

export const ITEM_TYPES = {
  turbo:  { label: 'TURBO',  icon: '🔥', color: '#ff8500' },
  shield: { label: 'SHIELD', icon: '🛡', color: '#00bbf9' },
  banana: { label: 'BANANA', icon: '🍌', color: '#fee440' },
  star:   { label: 'STAR',   icon: '⭐', color: '#ffd60a' },
  missile:{ label: 'MISSILE',icon: '🚀', color: '#ef476f' },
  oil:    { label: 'OIL SLICK', icon: '🛢', color: '#adb5bd' },
  magnet: { label: 'MAGNET', icon: '🧲', color: '#e63946' },
};

export const KEYS = {
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  item: ['Space', 'ShiftLeft', 'ShiftRight', 'KeyX'],
  drift: ['ControlLeft', 'ControlRight', 'KeyZ'],
};
