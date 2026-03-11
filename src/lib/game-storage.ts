import { get, put } from "@vercel/blob";
import type { GameState } from "@/types/game";
import { getState } from "@/lib/game-store";

const BLOB_PATH = "poker/game-state.json";

const initialState: GameState = {
  players: [],
  smallBlind: 5,
  bigBlind: 10,
  ante: 0,
  smallBlindIndex: 0,
  bigBlindIndex: 1,
  currentTurnIndex: 0,
  pot: 0,
  callAmount: 0,
};

function useBlob(): boolean {
  return typeof process !== "undefined" && !!process.env.BLOB_READ_WRITE_TOKEN;
}

/** Read current game state from storage (Blob if configured, else in-memory). */
export async function getStateFromStorage(): Promise<GameState> {
  if (!useBlob()) {
    return getState();
  }
  try {
    const result = await get(BLOB_PATH, {
      access: "private" as const,
      useCache: false,
    });
    if (!result || result.statusCode !== 200 || !result.stream) {
      return initialState;
    }
    const text = await new Response(result.stream).text();
    const parsed = JSON.parse(text) as GameState;
    if (!parsed || !Array.isArray(parsed.players)) return initialState;
    const n = parsed.players.length;
    return {
      ...initialState,
      ...parsed,
      players: parsed.players,
      smallBlindIndex: Math.min(parsed.smallBlindIndex ?? 0, Math.max(0, n - 1)),
      bigBlindIndex: Math.min(parsed.bigBlindIndex ?? 0, Math.max(0, n - 1)),
      currentTurnIndex: Math.min(parsed.currentTurnIndex ?? 0, Math.max(0, n - 1)),
    };
  } catch {
    return initialState;
  }
}

/** Write game state to storage (Blob if configured). In-memory mode: mutator already updated and notified. */
export async function saveStateToStorage(state: GameState): Promise<void> {
  if (!useBlob()) return;
  try {
    await put(BLOB_PATH, JSON.stringify(state), {
      access: "private",
      contentType: "application/json",
      addRandomSuffix: false,
      allowOverwrite: true,
    });
  } catch (e) {
    console.error("Failed to save game state to Blob:", e);
    throw e;
  }
}
