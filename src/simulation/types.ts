import Matter from 'matter-js';

export enum GamePhase {
  PREPARATION = 'PREPARATION',
  SEARCH = 'SEARCH',
  OVER = 'OVER'
}

export enum Difficulty {
  EASY = 'EASY',
  MEDIUM = 'MEDIUM',
  HARD = 'HARD'
}

export interface SimulationConfig {
  width: number;
  height: number;
  prepTime: number;
  searchTime: number;
  seekerFov: number;
  seekerRange: number;
  agentSpeed: number;
  toolMass: number;
}

export const DIFFICULTY_CONFIGS: Record<Difficulty, SimulationConfig> = {
  [Difficulty.EASY]: {
    width: 800,
    height: 600,
    prepTime: 20,
    searchTime: 40,
    seekerFov: Math.PI * 2 / 3, // 120 deg
    seekerRange: 250,
    agentSpeed: 0.0004,
    toolMass: 5,
  },
  [Difficulty.MEDIUM]: {
    width: 800,
    height: 600,
    prepTime: 15,
    searchTime: 30,
    seekerFov: Math.PI / 2, // 90 deg
    seekerRange: 300,
    agentSpeed: 0.0006,
    toolMass: 10,
  },
  [Difficulty.HARD]: {
    width: 800,
    height: 600,
    prepTime: 10,
    searchTime: 25,
    seekerFov: Math.PI / 3, // 60 deg
    seekerRange: 350,
    agentSpeed: 0.0008,
    toolMass: 20,
  }
};

export const CONFIG = DIFFICULTY_CONFIGS[Difficulty.MEDIUM];

export interface Point {
  x: number;
  y: number;
}

export enum AgentType {
  HIDER = 'HIDER',
  SEEKER = 'SEEKER'
}

export const COLORS = {
  HIDER: '#00FF00', // Neon Green
  SEEKER: '#FF0000', // Neon Red
  WALL: '#333333',
  TOOL: '#666666',
  VISION: 'rgba(255, 0, 0, 0.2)',
  BACKGROUND: '#0A0A0A',
};
