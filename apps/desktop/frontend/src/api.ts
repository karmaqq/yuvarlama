/* ═══════════════════════════════════════════════════════════════════════════ */
/*                          RUST KÖPRÜSÜ                                    */
/* ═══════════════════════════════════════════════════════════════════════════ */

import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import type { ClientCommand, GameEvent, Snapshot } from './types';

/* ─────────────────── getSnapshot ─────────────────── */
export async function getSnapshot(): Promise<Snapshot> {
  return invoke<Snapshot>('snapshot');
}

/* ─────────────────── sendCommand ─────────────────── */
export async function sendCommand(command: ClientCommand): Promise<GameEvent[]> {
  return invoke<GameEvent[]>('command', { cmd: command });
}

/* ─────────────────── listenEvents ─────────────────── */
export async function listenEvents(onEvent: (event: GameEvent) => void): Promise<() => void> {
  return listen<GameEvent>('game_event', (payload) => onEvent(payload.payload));
}
