"use client";

import { useCallback, useEffect, useState } from "react";
import { useGame } from "@/context/GameContext";
import type { PlayerAction } from "@/types/game";

const PLAYER_ID_KEY = "poker-player-id";

export default function HomePage() {
  const game = useGame();
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [chips, setChips] = useState("");
  const [raiseAmount, setRaiseAmount] = useState("");

  // Restore player id from sessionStorage after mount (client-only; avoids hydration mismatch)
  useEffect(() => {
    const stored = sessionStorage.getItem(PLAYER_ID_KEY);
    if (stored) setPlayerId(stored);
  }, []);

  // Clear player id only when state clearly doesn't include us (avoids clearing on stale/empty Blob reads)
  const playerInGame = playerId ? game.getPlayerById(playerId) : null;
  const shouldClearPlayerId =
    playerId && !playerInGame && game.players.length > 0;
  useEffect(() => {
    if (!shouldClearPlayerId) return;
    const id = requestAnimationFrame(() => setPlayerId(null));
    return () => cancelAnimationFrame(id);
  }, [shouldClearPlayerId]);

  const handleJoin = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const chipNum = parseInt(chips, 10);
      if (!name.trim() || isNaN(chipNum) || chipNum < 0) return;
      try {
        const id = await game.addPlayer(name.trim(), chipNum);
        sessionStorage.setItem(PLAYER_ID_KEY, id);
        setPlayerId(id);
      } catch {
        // e.g. network error
      }
    },
    [game, name, chips]
  );

  const handleAction = useCallback(
    (action: PlayerAction, id: string) => {
      if (action === "raise") {
        const amt = parseInt(raiseAmount, 10);
        if (!isNaN(amt) && amt > 0) game.playerAction(id, action, amt);
        return;
      }
      game.playerAction(id, action);
    },
    [game, raiseAmount]
  );

  const handleLeave = useCallback(() => {
    sessionStorage.removeItem(PLAYER_ID_KEY);
    setPlayerId(null);
    setName("");
    setChips("");
  }, []);

  const player = playerId ? game.getPlayerById(playerId) : null;

  if (playerId && !player) {
    return (
      <main className="mx-auto max-w-md px-4 py-8">
        {game.players.length === 0 ? (
          <p className="text-stone-400">Loading your seat…</p>
        ) : (
          <>
            <p className="text-stone-400 mb-4">You are not in this game.</p>
            <button
              type="button"
              onClick={handleLeave}
              className="rounded bg-stone-700 px-4 py-2 text-sm hover:bg-stone-600"
            >
              Join as new player
            </button>
          </>
        )}
      </main>
    );
  }

  if (!player) {
    return (
      <main className="mx-auto max-w-md px-4 py-12">
        <h1 className="text-2xl font-bold text-amber-400 mb-6">POKER? BARELY KNOW HER?</h1>
        <form onSubmit={handleJoin} className="flex flex-col gap-4">
          <div>
            <label className="block text-sm text-stone-400 mb-1">Got a name punk?</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded border border-stone-600 bg-stone-900 px-3 py-2 text-stone-100 placeholder-stone-500 focus:border-amber-500 focus:outline-none"
              placeholder="Name"
              required
            />
          </div>
          <div>
            <label className="block text-sm text-stone-400 mb-1">Chips</label>
            <input
              type="number"
              min={0}
              value={chips}
              onChange={(e) => setChips(e.target.value)}
              className="w-full rounded border border-stone-600 bg-stone-900 px-3 py-2 text-stone-100 placeholder-stone-500 focus:border-amber-500 focus:outline-none"
              placeholder="0"
              required
            />
          </div>
          <button
            type="submit"
            className="rounded bg-amber-600 px-4 py-3 font-medium text-stone-950 hover:bg-amber-500"
          >
            Join game
          </button>
        </form>
      </main>
    );
  }

  const handStarted = game.callAmount > 0;
  const positionLabel = game.getPositionLabel(player.id);
  const isMyTurn = game.isPlayerTurn(player.id);
  const validActions = game.getValidActions(player.id);
  const toCall = game.getCallAmount(player.id);

  return (
    <main className="mx-auto max-w-md px-4 py-8">
      <div className="rounded-xl border border-stone-700 bg-stone-900/50 p-6 mb-6">
        <p className="text-stone-400 text-sm">{player.name}</p>
        {positionLabel && (
          <p className="text-amber-300/90 text-sm font-medium mt-0.5">You are the {positionLabel}</p>
        )}
        <p className="text-3xl font-bold text-amber-400 mt-1">{player.chips} chips</p>
        {player.betThisRound > 0 && (
          <p className="text-stone-500 text-sm mt-1">Bet this round: {player.betThisRound}</p>
        )}
        {player.hasFolded && (
          <p className="text-red-400 text-sm mt-2 font-medium">Folded</p>
        )}
        {player.isAllIn && !player.hasFolded && (
          <p className="text-amber-300 text-sm mt-2 font-medium">All in</p>
        )}
        {game.pot > 0 && (
          <p className="text-stone-300 text-sm mt-3 pt-3 border-t border-stone-700">Pot: {game.pot} chips</p>
        )}
      </div>

      {!handStarted && (
        <p className="text-stone-500 text-center py-4 rounded-xl border border-stone-700 bg-stone-900/30 px-4">
          Waiting for the overlord to start the hand.
        </p>
      )}

      {handStarted && !isMyTurn && (
        <p className="text-stone-500 text-center py-4">
          Waiting for your turn...
        </p>
      )}

      {handStarted && isMyTurn && validActions.length > 0 && (
        <div className="rounded-xl border border-stone-700 bg-stone-900/50 p-6">
          <p className="text-amber-400 font-medium mb-4">Your turn</p>
          <div className="flex flex-wrap gap-2">
            {validActions.includes("check") && (
              <button
                type="button"
                onClick={() => handleAction("check", player.id)}
                className="rounded-lg bg-stone-600 px-4 py-2 text-sm font-medium hover:bg-stone-500"
              >
                Check
              </button>
            )}
            {validActions.includes("call") && (
              <button
                type="button"
                onClick={() => handleAction("call", player.id)}
                className="rounded-lg bg-stone-600 px-4 py-2 text-sm font-medium hover:bg-stone-500"
              >
                Call {toCall}
              </button>
            )}
            {validActions.includes("raise") && (
              <div className="flex items-center gap-2 flex-wrap">
                <input
                  type="number"
                  min={game.callAmount - player.betThisRound + 1}
                  value={raiseAmount}
                  onChange={(e) => setRaiseAmount(e.target.value)}
                  className="w-24 rounded border border-stone-600 bg-stone-800 px-2 py-2 text-sm"
                  placeholder="Amount"
                />
                <button
                  type="button"
                  onClick={() => handleAction("raise", player.id)}
                  className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-stone-950 hover:bg-amber-500"
                >
                  Raise
                </button>
              </div>
            )}
            {validActions.includes("fold") && (
              <button
                type="button"
                onClick={() => handleAction("fold", player.id)}
                className="rounded-lg bg-red-900/60 px-4 py-2 text-sm font-medium text-red-300 hover:bg-red-900/80"
              >
                Fold
              </button>
            )}
            {validActions.includes("all-in") && (
              <button
                type="button"
                onClick={() => handleAction("all-in", player.id)}
                className="rounded-lg bg-amber-700 px-4 py-2 text-sm font-medium text-amber-100 hover:bg-amber-600"
              >
                All in ({player.chips})
              </button>
            )}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={handleLeave}
        className="mt-8 text-sm text-stone-500 hover:text-stone-300"
      >
        Leave game
      </button>
    </main>
  );
}
