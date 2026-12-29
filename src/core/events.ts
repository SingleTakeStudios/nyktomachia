import type { Vector3 } from 'three';
import type { Source } from '../entities/foe.ts';

/** Every cross-system message in the game. Systems never call each other for side effects like score or banter; they emit. */
export interface GameEvents {
  alienKilled: { kind: string; pos: Vector3; by: Source };
  objectDestroyed: { id: string; pos: Vector3 };
  playerHurt: { amount: number };
  playerDowned: { byAlien: boolean };
  partnerDowned: null;
  partnerRevived: null;
  playerRevived: null;
  vehicleEntered: { kind: string };
  vehicleExited: null;
  vehicleCrash: { impact: number };
  vehicleAirtime: { seconds: number };
  pedHit: { pos: Vector3 };
  shotFired: { pos: Vector3; loud: number };
  explosion: { pos: Vector3; radius: number };
  delivery: { tip: number };
  pickup: { kind: string };
  missionStart: { id: string };
  missionDone: { id: string };
  checkpoint: null;
  heroSwapped: null;
  overdrive: null;
  toast: { text: string; tone?: 'good' | 'bad' | 'info' };
}
type Handler<T> = (payload: T) => void;

export class EventBus {
  private map = new Map<keyof GameEvents, Handler<never>[]>();
  on<K extends keyof GameEvents>(key: K, fn: Handler<GameEvents[K]>): void {
    const list = this.map.get(key) ?? [];
    list.push(fn as Handler<never>);
    this.map.set(key, list);
  }
  emit<K extends keyof GameEvents>(key: K, payload: GameEvents[K]): void {
    for (const fn of this.map.get(key) ?? []) (fn as Handler<GameEvents[K]>)(payload);
  }
}
