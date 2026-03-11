import type { GameState, Player, PlayerAction } from "@/types/game";

function generateId() {
  return Math.random().toString(36).slice(2, 11);
}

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

function getNextTurnIndex(state: GameState): number {
  const { players, currentTurnIndex } = state;
  const active = players.filter((p) => !p.hasFolded && !p.isAllIn);
  if (active.length <= 1) return currentTurnIndex;
  const n = players.length;
  for (let i = 1; i <= n; i++) {
    const idx = (currentTurnIndex + i) % n;
    const p = players[idx];
    if (!p.hasFolded && !p.isAllIn) return idx;
  }
  return currentTurnIndex;
}

let state: GameState = { ...initialState };

const subscribers = new Set<(s: GameState) => void>();

function notify() {
  const snapshot = JSON.parse(JSON.stringify(state)) as GameState;
  subscribers.forEach((cb) => cb(snapshot));
}

export function getState(): GameState {
  return JSON.parse(JSON.stringify(state)) as GameState;
}

/** Load state from external storage (e.g. Blob) before applying actions. In-memory only; does not notify. */
export function hydrate(s: GameState): void {
  state = JSON.parse(JSON.stringify(s)) as GameState;
}

export function subscribe(cb: (s: GameState) => void): () => void {
  subscribers.add(cb);
  return () => subscribers.delete(cb);
}

export function addPlayer(name: string, chips: number): string {
  const id = generateId();
  const newPlayer: Player = {
    id,
    name: name.trim() || "Player",
    chips,
    betThisRound: 0,
    hasFolded: false,
    isAllIn: false,
  };
  state.players = [...state.players, newPlayer];
  if (state.players.length === 1) {
    state.smallBlindIndex = 0;
    state.bigBlindIndex = 0;
  } else if (state.players.length === 2) {
    state.smallBlindIndex = 0;
    state.bigBlindIndex = 1;
  }
  notify();
  return id;
}

export function removePlayer(id: string): void {
  const idx = state.players.findIndex((p) => p.id === id);
  if (idx === -1) return;
  state.pot += state.players[idx].betThisRound ?? 0;
  state.players = state.players.filter((p) => p.id !== id);
  if (state.players.length === 0) {
    state = { ...initialState, players: [] };
    notify();
    return;
  }
  const adjust = (i: number) => (i > idx ? i - 1 : i === idx ? 0 : i);
  state.smallBlindIndex = Math.min(adjust(state.smallBlindIndex), state.players.length - 1);
  state.bigBlindIndex = Math.min(adjust(state.bigBlindIndex), state.players.length - 1);
  state.currentTurnIndex = Math.min(adjust(state.currentTurnIndex), state.players.length - 1);
  notify();
}

export function setBlinds(small: number, big: number): void {
  state.smallBlind = small;
  state.bigBlind = big;
  notify();
}

export function setAnte(ante: number): void {
  state.ante = Math.max(0, ante);
  notify();
}

export function setSmallBlindIndex(index: number): void {
  state.smallBlindIndex = Math.max(0, Math.min(index, state.players.length - 1));
  notify();
}

export function setBigBlindIndex(index: number): void {
  state.bigBlindIndex = Math.max(0, Math.min(index, state.players.length - 1));
  notify();
}

export function reorderPlayers(orderedPlayerIds: string[]): void {
  if (orderedPlayerIds.length !== state.players.length) return;
  const idSet = new Set(state.players.map((p) => p.id));
  const inputSet = new Set(orderedPlayerIds);
  if (orderedPlayerIds.some((id) => !idSet.has(id)) || inputSet.size !== idSet.size) return;
  const playerById = new Map(state.players.map((p) => [p.id, p]));
  const newPlayers = orderedPlayerIds.map((id) => playerById.get(id)!);
  const oldSbId = state.players[state.smallBlindIndex]?.id;
  const oldBbId = state.players[state.bigBlindIndex]?.id;
  const oldTurnId = state.players[state.currentTurnIndex]?.id;
  state.players = newPlayers;
  state.smallBlindIndex = oldSbId != null ? newPlayers.findIndex((p) => p.id === oldSbId) : 0;
  state.bigBlindIndex = oldBbId != null ? newPlayers.findIndex((p) => p.id === oldBbId) : 0;
  state.currentTurnIndex = oldTurnId != null ? newPlayers.findIndex((p) => p.id === oldTurnId) : 0;
  if (state.smallBlindIndex === -1) state.smallBlindIndex = 0;
  if (state.bigBlindIndex === -1) state.bigBlindIndex = Math.min(1, state.players.length - 1);
  if (state.currentTurnIndex === -1) state.currentTurnIndex = 0;
  notify();
}

export function startHand(): void {
  if (state.players.length < 3) return;
  const players = state.players.map((p, i) => ({
    ...p,
    betThisRound: 0,
    hasFolded: false,
    isAllIn: false,
    isSmallBlind: i === state.smallBlindIndex,
    isBigBlind: i === state.bigBlindIndex,
  }));
  const sb = players[state.smallBlindIndex];
  const bb = players[state.bigBlindIndex];
  const smallBlindAmt = Math.min(state.smallBlind, sb.chips);
  const bigBlindAmt = Math.min(state.bigBlind, bb.chips);
  const anteAmt = Math.min(state.ante, Math.min(...players.map((p) => p.chips)));
  let pot = state.pot;
  const afterBlinds = players.map((p, i) => {
    let chips = p.chips;
    let betThisRound = 0;
    if (i === state.smallBlindIndex) {
      chips -= smallBlindAmt;
      betThisRound = smallBlindAmt;
      pot += smallBlindAmt;
    } else if (i === state.bigBlindIndex) {
      chips -= bigBlindAmt;
      betThisRound = bigBlindAmt;
      pot += bigBlindAmt;
    }
    chips -= anteAmt;
    pot += anteAmt;
    return { ...p, chips, betThisRound };
  });
  state.players = afterBlinds;
  state.pot = pot;
  state.callAmount = Math.max(smallBlindAmt, bigBlindAmt);
  // First to act is Under the Gun (left of Big Blind), not the Big Blind
  state.currentTurnIndex = (state.bigBlindIndex + 1) % state.players.length;
  notify();
}

export function setPlayerChips(playerId: string, chips: number): void {
  const p = state.players.find((x) => x.id === playerId);
  if (!p) return;
  p.chips = Math.max(0, chips);
  notify();
}

export function playerAction(playerId: string, action: PlayerAction, raiseAmount?: number): void {
  const idx = state.players.findIndex((p) => p.id === playerId);
  if (idx === -1) return;
  const player = state.players[idx];
  if (player.hasFolded || player.isAllIn) return;
  if (state.currentTurnIndex !== idx) return;

  const players = [...state.players];
  let newCallAmount = state.callAmount;

  if (action === "fold") {
    players[idx] = { ...player, hasFolded: true };
    state.players = players;
    state.currentTurnIndex = getNextTurnIndex({ ...state, players, currentTurnIndex: idx });
    notify();
    return;
  }

  if (action === "check") {
    if (player.betThisRound < state.callAmount) return;
    state.currentTurnIndex = getNextTurnIndex({ ...state, players, currentTurnIndex: idx });
    notify();
    return;
  }

  if (action === "call") {
    const toCall = state.callAmount - player.betThisRound;
    const actual = Math.min(toCall, player.chips);
    const isAllIn = actual < toCall;
    players[idx] = {
      ...player,
      chips: player.chips - actual,
      betThisRound: player.betThisRound + actual,
      isAllIn: isAllIn || player.chips - actual === 0,
    };
    state.players = players;
    state.pot += actual;
    state.currentTurnIndex = getNextTurnIndex({ ...state, players, pot: state.pot, currentTurnIndex: idx });
    notify();
    return;
  }

  if (action === "raise" && raiseAmount != null) {
    const minRaise = state.callAmount - player.betThisRound;
    const totalBet = player.betThisRound + Math.max(minRaise, raiseAmount);
    const actual = Math.min(totalBet - player.betThisRound, player.chips);
    const isAllIn = actual < totalBet - player.betThisRound || player.chips - actual === 0;
    newCallAmount = player.betThisRound + actual;
    players[idx] = {
      ...player,
      chips: player.chips - actual,
      betThisRound: player.betThisRound + actual,
      isAllIn,
    };
    state.players = players;
    state.pot += actual;
    state.callAmount = newCallAmount;
    state.currentTurnIndex = getNextTurnIndex({
      ...state,
      players,
      pot: state.pot,
      callAmount: newCallAmount,
      currentTurnIndex: idx,
    });
    notify();
    return;
  }

  if (action === "all-in") {
    const actual = player.chips;
    players[idx] = {
      ...player,
      chips: 0,
      betThisRound: player.betThisRound + actual,
      isAllIn: true,
    };
    state.players = players;
    state.pot += actual;
    if (player.betThisRound + actual > newCallAmount) state.callAmount = player.betThisRound + actual;
    state.currentTurnIndex = getNextTurnIndex({
      ...state,
      players,
      pot: state.pot,
      callAmount: state.callAmount,
      currentTurnIndex: idx,
    });
    notify();
  }
}

export function declareWinner(playerId: string): void {
  const winnerIdx = state.players.findIndex((p) => p.id === playerId);
  if (winnerIdx === -1) return;
  state.players = state.players.map((p, i) => {
    const chips = i === winnerIdx ? p.chips + state.pot : p.chips;
    return {
      ...p,
      chips,
      betThisRound: 0,
      hasFolded: false,
      isAllIn: false,
      isSmallBlind: false,
      isBigBlind: false,
    };
  });
  state.pot = 0;
  state.callAmount = 0;
  const n = state.players.length;
  state.smallBlindIndex = (state.smallBlindIndex + 1) % n;
  state.bigBlindIndex = (state.bigBlindIndex + 1) % n;
  state.currentTurnIndex = state.smallBlindIndex;
  notify();
}
