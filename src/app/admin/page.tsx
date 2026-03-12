"use client";

import { useState } from "react";
import Link from "next/link";
import { useGame } from "@/context/GameContext";
import type { PlayerAction } from "@/types/game";

function getButtonIndex(bigBlindIndex: number, n: number): number {
  return (bigBlindIndex - 2 + n) % n;
}

export default function AdminPage() {
  const game = useGame();
  const [smallBlindInput, setSmallBlindInput] = useState(String(game.smallBlind));
  const [bigBlindInput, setBigBlindInput] = useState(String(game.bigBlind));
  const [anteInput, setAnteInput] = useState(String(game.ante));
  const [winnerId, setWinnerId] = useState("");
  const [chipsEdit, setChipsEdit] = useState<Record<string, string>>({});
  const [raiseAmount, setRaiseAmount] = useState("");

  const currentPlayer = game.getCurrentPlayer();
  const validActions = currentPlayer ? game.getValidActions(currentPlayer.id) : [];
  const toCall = currentPlayer ? game.getCallAmount(currentPlayer.id) : 0;

  const playForPlayer = (action: PlayerAction) => {
    if (!currentPlayer) return;
    if (action === "raise") {
      const amt = parseInt(raiseAmount, 10);
      if (!isNaN(amt) && amt > 0) {
        game.playerAction(currentPlayer.id, action, amt);
        setRaiseAmount("");
      }
      return;
    }
    game.playerAction(currentPlayer.id, action);
  };

  const setBlindsFromInput = () => {
    const small = parseInt(smallBlindInput, 10);
    const big = parseInt(bigBlindInput, 10);
    if (!isNaN(small) && !isNaN(big) && small >= 0 && big >= 0) {
      game.setBlinds(small, big);
    }
  };

  const setAnteFromInput = () => {
    const ante = parseInt(anteInput, 10);
    if (!isNaN(ante) && ante >= 0) game.setAnte(ante);
  };

  const handleDeclareWinner = () => {
    if (winnerId) {
      game.declareWinner(winnerId);
      setWinnerId("");
    }
  };

  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <div className="mb-8 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-amber-400">Admin</h1>
        <Link
          href="/"
          className="text-sm text-stone-400 hover:text-stone-200"
        >
          ← Back to game
        </Link>
      </div>

      <section className="mb-8 rounded-xl border border-stone-700 bg-stone-900/50 p-6">
        <h2 className="text-lg font-semibold text-stone-200 mb-4">Blinds & ante</h2>
        <div className="flex flex-wrap gap-4 items-end mb-4">
          <div>
            <label className="block text-sm text-stone-400 mb-1">Small blind</label>
            <div className="flex gap-2">
              <input
                type="number"
                min={0}
                value={smallBlindInput}
                onChange={(e) => setSmallBlindInput(e.target.value)}
                onBlur={setBlindsFromInput}
                className="w-24 rounded border border-stone-600 bg-stone-800 px-3 py-2"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm text-stone-400 mb-1">Big blind</label>
            <div className="flex gap-2">
              <input
                type="number"
                min={0}
                value={bigBlindInput}
                onChange={(e) => setBigBlindInput(e.target.value)}
                onBlur={setBlindsFromInput}
                className="w-24 rounded border border-stone-600 bg-stone-800 px-3 py-2"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm text-stone-400 mb-1">Ante</label>
            <div className="flex gap-2">
              <input
                type="number"
                min={0}
                value={anteInput}
                onChange={(e) => setAnteInput(e.target.value)}
                onBlur={setAnteFromInput}
                className="w-24 rounded border border-stone-600 bg-stone-800 px-3 py-2"
              />
            </div>
          </div>
        </div>
        {game.players.length > 0 && (
          <div className="flex flex-wrap gap-4 items-end">
            <div>
              <label className="block text-sm text-stone-400 mb-1">Small blind (who)</label>
              <select
                value={Math.min(game.smallBlindIndex, game.players.length - 1)}
                onChange={(e) => game.setSmallBlindIndex(Number(e.target.value))}
                className="rounded border border-stone-600 bg-stone-800 px-3 py-2"
              >
                {game.players.map((p, i) => (
                  <option key={p.id} value={i}>{p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm text-stone-400 mb-1">Big blind (who)</label>
              <select
                value={Math.min(game.bigBlindIndex, game.players.length - 1)}
                onChange={(e) => game.setBigBlindIndex(Number(e.target.value))}
                className="rounded border border-stone-600 bg-stone-800 px-3 py-2"
              >
                {game.players.map((p, i) => (
                  <option key={p.id} value={i}>{p.name}</option>
                ))}
              </select>
            </div>
          </div>
        )}
      </section>

      <section className="mb-8 rounded-xl border border-stone-700 bg-stone-900/50 p-6">
        <h2 className="text-lg font-semibold text-stone-200 mb-2">Pot</h2>
        <p className="text-2xl font-bold text-amber-400">{game.pot} chips</p>
      </section>

      <section className="mb-8 rounded-xl border border-stone-700 bg-stone-900/50 p-6">
        <h2 className="text-lg font-semibold text-stone-200 mb-2">Current turn</h2>
        {game.callAmount === 0 ? (
          <p className="text-stone-500">No hand in progress. Start a hand to see whose turn it is.</p>
        ) : !currentPlayer ? (
          <p className="text-stone-500">
            {game.pot > 0 ? "Showdown — no one left to act. Declare a winner below." : "Waiting for next action."}
          </p>
        ) : currentPlayer.hasFolded || currentPlayer.isAllIn ? (
          <p className="text-stone-500">
            <span className="text-stone-300">{currentPlayer.name}</span> has folded or is all in; turn will advance.
          </p>
        ) : (
          <>
            <p className="text-stone-200 mb-3">
              <span className="font-medium text-amber-400">{currentPlayer.name}</span>
              {toCall > 0 && (
                <span className="text-stone-500 ml-2">— to call: {toCall} chips</span>
              )}
            </p>
            <p className="text-sm text-stone-500 mb-4">Play their move:</p>
            <div className="flex flex-wrap gap-2 items-center">
              {validActions.includes("check") && (
                <button
                  type="button"
                  onClick={() => playForPlayer("check")}
                  className="rounded-lg bg-stone-600 px-4 py-2 text-sm font-medium hover:bg-stone-500"
                >
                  Check
                </button>
              )}
              {validActions.includes("call") && (
                <button
                  type="button"
                  onClick={() => playForPlayer("call")}
                  className="rounded-lg bg-stone-600 px-4 py-2 text-sm font-medium hover:bg-stone-500"
                >
                  Call {toCall}
                </button>
              )}
              {validActions.includes("raise") && (
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={currentPlayer ? game.callAmount - currentPlayer.betThisRound + 1 : 1}
                    placeholder="Amount"
                    value={raiseAmount}
                    onChange={(e) => setRaiseAmount(e.target.value)}
                    className="w-24 rounded border border-stone-600 bg-stone-800 px-2 py-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => playForPlayer("raise")}
                    className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-stone-950 hover:bg-amber-500"
                  >
                    Raise
                  </button>
                </div>
              )}
              {validActions.includes("fold") && (
                <button
                  type="button"
                  onClick={() => playForPlayer("fold")}
                  className="rounded-lg bg-red-900/60 px-4 py-2 text-sm font-medium text-red-300 hover:bg-red-900/80"
                >
                  Fold
                </button>
              )}
              {validActions.includes("all-in") && (
                <button
                  type="button"
                  onClick={() => playForPlayer("all-in")}
                  className="rounded-lg bg-amber-700 px-4 py-2 text-sm font-medium text-amber-100 hover:bg-amber-600"
                >
                  All in ({currentPlayer.chips})
                </button>
              )}
            </div>
          </>
        )}
      </section>

      <section className="mb-8 rounded-xl border border-stone-700 bg-stone-900/50 p-6">
        <h2 className="text-lg font-semibold text-stone-200 mb-4">Start hand</h2>
        <p className="text-sm text-stone-500 mb-3">
          Requires 3 players. Post blinds and ante; first to act is Under the Gun (left of the Big Blind).
        </p>
        <button
          type="button"
          onClick={game.startHand}
          disabled={game.players.length < 3}
          className="rounded bg-amber-600 px-4 py-2 font-medium text-stone-950 hover:bg-amber-500 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Start hand
        </button>
        {game.players.length > 0 && game.players.length < 3 && (
          <p className="text-amber-300/90 text-sm mt-2">Add {3 - game.players.length} more player(s) to start.</p>
        )}
      </section>

      <section className="rounded-xl border border-stone-700 bg-stone-900/50 p-6">
        <h2 className="text-lg font-semibold text-stone-200 mb-4">Declare winner</h2>
        <p className="text-sm text-stone-500 mb-3">
          Give the pot to the winning player. Blinds will rotate for the next hand.
        </p>
        <div className="flex flex-wrap gap-2 items-center">
          <select
            value={winnerId}
            onChange={(e) => setWinnerId(e.target.value)}
            className="rounded border border-stone-600 bg-stone-800 px-3 py-2"
          >
            <option value="">Select winner...</option>
            {game.players.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.chips} chips)
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleDeclareWinner}
            disabled={!winnerId || game.pot === 0}
            className="rounded bg-green-700 px-4 py-2 font-medium text-white hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Award pot
          </button>
        </div>
      </section>

      <section className="mb-8 rounded-xl border border-stone-700 bg-stone-900/50 p-6">
        <h2 className="text-lg font-semibold text-stone-200 mb-2">Players</h2>
        <p className="text-sm text-stone-500 mb-4">
          Order = seating order. Use ↑/↓ to reorder. Assign who is Small blind and Big blind below; Button and UTG are set from that.
        </p>
        {game.players.length === 0 ? (
          <p className="text-stone-500">No players yet. Join from the homepage.</p>
        ) : (
          <ul className="space-y-3">
            {game.players.map((player, index) => {
              const n = game.players.length;
              const buttonIndex = n >= 3 ? getButtonIndex(game.bigBlindIndex, n) : -1;
              const utgIndex = n >= 3 ? (game.bigBlindIndex + 1) % n : -1;
              const chipsValue = chipsEdit[player.id] ?? String(player.chips);
              const moveUp = () => {
                if (index <= 0) return;
                const ids = game.players.map((p) => p.id);
                [ids[index - 1], ids[index]] = [ids[index], ids[index - 1]];
                game.reorderPlayers(ids);
              };
              const moveDown = () => {
                if (index >= n - 1) return;
                const ids = game.players.map((p) => p.id);
                [ids[index], ids[index + 1]] = [ids[index + 1], ids[index]];
                game.reorderPlayers(ids);
              };
              return (
                <li
                  key={player.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-stone-700 bg-stone-800/50 px-4 py-3"
                >
                  <div className="flex items-center gap-2">
                    <div className="flex flex-col">
                      <button
                        type="button"
                        onClick={moveUp}
                        disabled={index === 0}
                        className="rounded border border-stone-600 bg-stone-800 p-1 text-stone-400 hover:bg-stone-700 hover:text-stone-200 disabled:opacity-30 disabled:cursor-not-allowed"
                        aria-label="Move up"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        onClick={moveDown}
                        disabled={index === n - 1}
                        className="rounded border border-stone-600 bg-stone-800 p-1 text-stone-400 hover:bg-stone-700 hover:text-stone-200 disabled:opacity-30 disabled:cursor-not-allowed"
                        aria-label="Move down"
                      >
                        ↓
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 flex-wrap flex-1 min-w-0">
                    <span className="font-medium text-stone-200">{player.name}</span>
                    {index === buttonIndex && (
                      <span className="rounded bg-stone-600 px-2 py-0.5 text-xs text-stone-300">
                        BTN
                      </span>
                    )}
                    {index === game.smallBlindIndex && (
                      <span className="rounded bg-stone-600 px-2 py-0.5 text-xs text-stone-300">
                        SB
                      </span>
                    )}
                    {index === game.bigBlindIndex && (
                      <span className="rounded bg-stone-600 px-2 py-0.5 text-xs text-stone-300">
                        BB
                      </span>
                    )}
                    {index === utgIndex && (
                      <span className="rounded bg-stone-600 px-2 py-0.5 text-xs text-stone-300">
                        UTG
                      </span>
                    )}
                    {player.hasFolded && (
                      <span className="text-red-400 text-sm">Folded</span>
                    )}
                    {player.isAllIn && !player.hasFolded && (
                      <span className="text-amber-300 text-sm">All in</span>
                    )}
                    {player.betThisRound > 0 && (
                      <span className="text-stone-500 text-sm">
                        Bet: {player.betThisRound}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <label className="sr-only">Chips for {player.name}</label>
                    <input
                      type="number"
                      min={0}
                      className="w-20 rounded border border-stone-600 bg-stone-800 px-2 py-1 text-sm text-right"
                      value={chipsValue}
                      onChange={(e) =>
                        setChipsEdit((prev) => ({ ...prev, [player.id]: e.target.value }))
                      }
                      onBlur={() => {
                        const v = parseInt(chipsValue, 10);
                        if (!isNaN(v) && v >= 0) {
                          game.setPlayerChips(player.id, v);
                          setChipsEdit((prev) => {
                            const next = { ...prev };
                            delete next[player.id];
                            return next;
                          });
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.currentTarget.blur();
                        }
                      }}
                    />
                    <span className="text-stone-500 text-sm">chips</span>
                    <button
                      type="button"
                      onClick={() => game.removePlayer(player.id)}
                      className="rounded bg-red-900/60 px-2 py-1 text-sm text-red-300 hover:bg-red-900/80"
                    >
                      Remove
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
