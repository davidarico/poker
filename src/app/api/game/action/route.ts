import type { PlayerAction } from "@/types/game";
import * as game from "@/lib/game-store";

export const dynamic = "force-dynamic";

type ActionPayload =
  | { type: "addPlayer"; name: string; chips: number }
  | { type: "removePlayer"; id: string }
  | { type: "setBlinds"; small: number; big: number }
  | { type: "setAnte"; ante: number }
  | { type: "setSmallBlindIndex"; index: number }
  | { type: "setBigBlindIndex"; index: number }
  | { type: "startHand" }
  | { type: "playerAction"; playerId: string; action: PlayerAction; raiseAmount?: number }
  | { type: "declareWinner"; playerId: string }
  | { type: "setPlayerChips"; playerId: string; chips: number }
  | { type: "reorderPlayers"; playerIds: string[] };

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as ActionPayload;
    switch (body.type) {
      case "addPlayer": {
        const playerId = game.addPlayer(body.name, body.chips);
        return Response.json({ ok: true, playerId });
      }
      case "removePlayer":
        game.removePlayer(body.id);
        return Response.json({ ok: true });
      case "setBlinds":
        game.setBlinds(body.small, body.big);
        return Response.json({ ok: true });
      case "setAnte":
        game.setAnte(body.ante);
        return Response.json({ ok: true });
      case "setSmallBlindIndex":
        game.setSmallBlindIndex(body.index);
        return Response.json({ ok: true });
      case "setBigBlindIndex":
        game.setBigBlindIndex(body.index);
        return Response.json({ ok: true });
      case "startHand":
        game.startHand();
        return Response.json({ ok: true });
      case "playerAction":
        game.playerAction(body.playerId, body.action, body.raiseAmount);
        return Response.json({ ok: true });
      case "declareWinner":
        game.declareWinner(body.playerId);
        return Response.json({ ok: true });
      case "setPlayerChips":
        game.setPlayerChips(body.playerId, body.chips);
        return Response.json({ ok: true });
      case "reorderPlayers":
        game.reorderPlayers(body.playerIds);
        return Response.json({ ok: true });
      default:
        return Response.json({ ok: false, error: "Unknown action" }, { status: 400 });
    }
  } catch (e) {
    return Response.json(
      { ok: false, error: e instanceof Error ? e.message : "Bad request" },
      { status: 400 }
    );
  }
}
