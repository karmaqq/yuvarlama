/* ═══════════════════════════════════════════════════════════════════════════ */
/*                          RUST KÖPRÜSÜ                                    */
/* ═══════════════════════════════════════════════════════════════════════════ */

import { invoke } from '@tauri-apps/api/core';
import { demoCommand, demoSnapshot } from './demo';
import type { ClientCommand, GameEvent, Snapshot } from './types';

const inTauri = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

/* ─────────────────── isDemoMode ─────────────────── */
export function isDemoMode(): boolean {
  return !inTauri;
}

/* ─────────────────── getSnapshot ─────────────────── */
export async function getSnapshot(): Promise<Snapshot> {
  if (!inTauri) {
    return demoSnapshot();
  }
  return invoke<Snapshot>('snapshot');
}

/* ─────────────────── sendCommand ─────────────────── */
export async function sendCommand(command: ClientCommand): Promise<GameEvent[]> {
  if (!inTauri) {
    return demoCommand(command);
  }
  return invoke<GameEvent[]>('command', { cmd: command });
}

/* ─────────────────── listenEvents ─────────────────── */
export async function listenEvents(onEvent: (event: GameEvent) => void): Promise<() => void> {
  if (!inTauri) {
    return () => {};
  }
  const { listen } = await import('@tauri-apps/api/event');
  return listen<GameEvent>('game_event', (payload) => onEvent(payload.payload));
}
