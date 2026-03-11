import type { PlayerAction } from "@/types/game";
import * as game from "@/lib/game-store";
import { getStateFromStorage, saveStateToStorage } from "@/lib/game-storage";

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
    const loaded = await getStateFromStorage();
    game.hydrate(loaded);

    let res: Response;
    switch (body.type) {
      case "addPlayer": {
        const playerId = game.addPlayer(body.name, body.chips);
        res = Response.json({ ok: true, playerId });
        break;
      }
      case "removePlayer":
        game.removePlayer(body.id);
        res = Response.json({ ok: true });
        break;
      case "setBlinds":
        game.setBlinds(body.small, body.big);
        res = Response.json({ ok: true });
        break;
      case "setAnte":
        game.setAnte(body.ante);
        res = Response.json({ ok: true });
        break;
      case "setSmallBlindIndex":
        game.setSmallBlindIndex(body.index);
        res = Response.json({ ok: true });
        break;
      case "setBigBlindIndex":
        game.setBigBlindIndex(body.index);
        res = Response.json({ ok: true });
        break;
      case "startHand":
        game.startHand();
        res = Response.json({ ok: true });
        break;
      case "playerAction":
        game.playerAction(body.playerId, body.action, body.raiseAmount);
        res = Response.json({ ok: true });
        break;
      case "declareWinner":
        game.declareWinner(body.playerId);
        res = Response.json({ ok: true });
        break;
      case "setPlayerChips":
        game.setPlayerChips(body.playerId, body.chips);
        res = Response.json({ ok: true });
        break;
      case "reorderPlayers":
        game.reorderPlayers(body.playerIds);
        res = Response.json({ ok: true });
        break;
      default:
        return Response.json({ ok: false, error: "Unknown action" }, { status: 400 });
    }

    await saveStateToStorage(game.getState());
    return res;
  } catch (e) {
    return Response.json(
      { ok: false, error: e instanceof Error ? e.message : "Bad request" },
      { status: 400 }
    );
  }
}
