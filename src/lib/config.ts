export const COLORS = {
  alive: '#7ee787',
  dead: '#161b22',
  gridLine: '#0f1115',
} as const;

export const VIEW = {
  initialCellSize: 8,
  minCellSize: 1,
  maxCellSize: 64,
  gridLinesMinCellSize: 6,
  zoomSensitivity: 0.0015,
  fitPadding: 4,
  tapSlop: 4,
} as const;

export const SIMULATION = {
  defaultFps: 20,
  minFps: 1,
  maxFps: 60,
  randomDensity: 0.25,
  initialSeed: { x: -80, y: -50, w: 160, h: 100 },
} as const;
