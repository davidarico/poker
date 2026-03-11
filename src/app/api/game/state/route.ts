import { getStateFromStorage } from "@/lib/game-storage";

export const dynamic = "force-dynamic";

export async function GET() {
  const state = await getStateFromStorage();
  return Response.json(state);
}
