import { Vector3 } from 'three';

export enum AppPhase {
  TREE = 'tree',
  BLOOMING = 'blooming',
  NEBULA = 'nebula',
  COLLAPSING = 'collapsing'
}

export enum GestureType {
  NONE = 'None',
  OPEN_PALM = 'Open_Palm',
  CLOSED_FIST = 'Closed_Fist',
  POINTING_UP = 'Pointing_Up'
}

export interface ParticleData {
  position: Vector3;
  targetPosition: Vector3;
  nebulaPosition: Vector3;
  color: string;
  speed: number;
}

export interface PhotoData {
  url: string;
  position: Vector3;
  rotation: Vector3;
}
