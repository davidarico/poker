"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { GameState, Player, PlayerAction } from "@/types/game";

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

type GameContextValue = GameState & {
  addPlayer: (name: string, chips: number) => Promise<string>;
  removePlayer: (id: string) => void;
  setBlinds: (small: number, big: number) => void;
  setAnte: (ante: number) => void;
  setSmallBlindIndex: (index: number) => void;
  setBigBlindIndex: (index: number) => void;
  playerAction: (playerId: string, action: PlayerAction, raiseAmount?: number) => void;
  declareWinner: (playerId: string) => void;
  startHand: () => void;
  getPlayerById: (id: string) => Player | undefined;
  getCurrentPlayer: () => Player | undefined;
  isPlayerTurn: (playerId: string) => boolean;
  getValidActions: (playerId: string) => PlayerAction[];
  getCallAmount: (playerId: string) => number;
  getPositionLabel: (playerId: string) => string | null;
  setPlayerChips: (playerId: string, chips: number) => void;
  reorderPlayers: (playerIds: string[]) => void;
  isConnected: boolean;
};

const GameContext = createContext<GameContextValue | null>(null);

type ActionResponse = { ok: boolean; playerId?: string; state?: GameState; error?: string };

async function postAction(body: object): Promise<ActionResponse> {
  const res = await fetch("/api/game/action", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json()) as ActionResponse;
  if (!res.ok) throw new Error(data.error ?? "Request failed");
  return data;
}

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<GameState>(initialState);
  const [isConnected, setIsConnected] = useState(false);

  // Poll state (works on Vercel and locally; keeps everyone in sync when using Blob)
  useEffect(() => {
    const fetchState = async () => {
      try {
        const res = await fetch("/api/game/state");
        if (!res.ok) return;
        const next = (await res.json()) as GameState;
        if (!next || !Array.isArray(next.players)) return;
        setState((prev) => {
          // Don't overwrite with stale empty state (avoids flash after join or on slow Blob reads)
          if (next.players.length === 0 && prev.players.length > 0) return prev;
          return next;
        });
        setIsConnected(true);
      } catch {
        setIsConnected(false);
      }
    };
    fetchState();
    const interval = setInterval(fetchState, 2500);
    return () => clearInterval(interval);
  }, []);

  // SSE stream for instant updates when running in-memory (e.g. local dev)
  useEffect(() => {
    const url = typeof window !== "undefined" ? `${window.location.origin}/api/game/stream` : "";
    if (!url) return;
    const es = new EventSource(url);
    es.onmessage = (e) => {
      try {
        const next = JSON.parse(e.data) as GameState;
        if (next && Array.isArray(next.players)) setState(next);
      } catch {
        // ignore
      }
    };
    return () => es.close();
  }, []);

  const addPlayer = useCallback(async (name: string, chips: number): Promise<string> => {
    const data = await postAction({ type: "addPlayer", name, chips });
    if (data.state) setState(data.state);
    if (data.playerId) return data.playerId;
    throw new Error("No player id returned");
  }, []);

  const removePlayer = useCallback((id: string) => {
    postAction({ type: "removePlayer", id }).then((data) => {
      if (data.state) setState(data.state);
    }).catch(() => {});
  }, []);

  const applyStateFromResponse = useCallback((data: ActionResponse) => {
    if (data.state) setState(data.state);
  }, []);

  const setBlinds = useCallback((small: number, big: number) => {
    postAction({ type: "setBlinds", small, big }).then(applyStateFromResponse).catch(() => {});
  }, [applyStateFromResponse]);

  const setAnte = useCallback((ante: number) => {
    postAction({ type: "setAnte", ante }).then(applyStateFromResponse).catch(() => {});
  }, [applyStateFromResponse]);

  const setSmallBlindIndex = useCallback((index: number) => {
    postAction({ type: "setSmallBlindIndex", index }).then(applyStateFromResponse).catch(() => {});
  }, [applyStateFromResponse]);

  const setBigBlindIndex = useCallback((index: number) => {
    postAction({ type: "setBigBlindIndex", index }).then(applyStateFromResponse).catch(() => {});
  }, [applyStateFromResponse]);

  const startHand = useCallback(() => {
    postAction({ type: "startHand" }).then(applyStateFromResponse).catch(() => {});
  }, [applyStateFromResponse]);

  const playerAction = useCallback((playerId: string, action: PlayerAction, raiseAmount?: number) => {
    postAction({ type: "playerAction", playerId, action, raiseAmount }).then(applyStateFromResponse).catch(() => {});
  }, [applyStateFromResponse]);

  const declareWinner = useCallback((playerId: string) => {
    postAction({ type: "declareWinner", playerId }).then(applyStateFromResponse).catch(() => {});
  }, [applyStateFromResponse]);

  const setPlayerChips = useCallback((playerId: string, chips: number) => {
    postAction({ type: "setPlayerChips", playerId, chips }).then(applyStateFromResponse).catch(() => {});
  }, [applyStateFromResponse]);

  const reorderPlayers = useCallback((playerIds: string[]) => {
    postAction({ type: "reorderPlayers", playerIds }).then(applyStateFromResponse).catch(() => {});
  }, [applyStateFromResponse]);

  const getPositionLabel = useCallback(
    (playerId: string): string | null => {
      const index = state.players.findIndex((p) => p.id === playerId);
      if (index === -1 || state.players.length < 3) return null;
      const n = state.players.length;
      const buttonIndex = (state.bigBlindIndex - 2 + n) % n;
      const utgIndex = (state.bigBlindIndex + 1) % n;
      if (index === buttonIndex) return "Button";
      if (index === state.smallBlindIndex) return "Small blind";
      if (index === state.bigBlindIndex) return "Big blind";
      if (index === utgIndex) return "Under the Gun";
      return null;
    },
    [state.players, state.smallBlindIndex, state.bigBlindIndex]
  );

  const getPlayerById = useCallback(
    (id: string) => state.players.find((p) => p.id === id),
    [state.players]
  );

  const getCurrentPlayer = useCallback(() => state.players[state.currentTurnIndex], [state]);

  const isPlayerTurn = useCallback(
    (playerId: string) => state.players[state.currentTurnIndex]?.id === playerId,
    [state.currentTurnIndex, state.players]
  );

  const getValidActions = useCallback(
    (playerId: string): PlayerAction[] => {
      const player = state.players.find((p) => p.id === playerId);
      if (!player || player.hasFolded || player.isAllIn) return [];
      if (!isPlayerTurn(playerId)) return [];
      const toCall = state.callAmount - player.betThisRound;
      const canCheck = toCall <= 0;
      const canCall = toCall > 0 && player.chips >= toCall;
      const canRaise = player.chips > toCall;
      const actions: PlayerAction[] = [];
      if (canCheck) actions.push("check");
      if (canCall) actions.push("call");
      if (canRaise) actions.push("raise");
      actions.push("fold");
      actions.push("all-in");
      return actions;
    },
    [state, isPlayerTurn]
  );

  const getCallAmount = useCallback(
    (playerId: string) => {
      const player = state.players.find((p) => p.id === playerId);
      if (!player) return 0;
      return Math.max(0, state.callAmount - player.betThisRound);
    },
    [state]
  );

  const value = useMemo<GameContextValue>(
    () => ({
      ...state,
      addPlayer,
      removePlayer,
      setBlinds,
      setAnte,
      setSmallBlindIndex,
      setBigBlindIndex,
      playerAction,
      declareWinner,
      startHand,
      getPlayerById,
      getCurrentPlayer,
      isPlayerTurn,
      getValidActions,
      getCallAmount,
      getPositionLabel,
      setPlayerChips,
      reorderPlayers,
      isConnected,
    }),
    [
      state,
      isConnected,
      addPlayer,
      removePlayer,
      setBlinds,
      setAnte,
      setSmallBlindIndex,
      setBigBlindIndex,
      playerAction,
      declareWinner,
      startHand,
      getPlayerById,
      getCurrentPlayer,
      isPlayerTurn,
      getValidActions,
      getCallAmount,
      getPositionLabel,
      setPlayerChips,
      reorderPlayers,
    ]
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error("useGame must be used within GameProvider");
  return ctx;
}
