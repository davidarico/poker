import { getState, subscribe } from "@/lib/game-store";

export const dynamic = "force-dynamic";

export async function GET() {
  let unsub: (() => void) | null = null;
  const stream = new ReadableStream({
    start(controller) {
      const enc = new TextEncoder();
      function send(state: unknown) {
        try {
          controller.enqueue(enc.encode(`data: ${JSON.stringify(state)}\n\n`));
        } catch {
          // client may have closed
        }
      }
      send(getState());
      unsub = subscribe((state) => send(state));
    },
    cancel() {
      unsub?.();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
