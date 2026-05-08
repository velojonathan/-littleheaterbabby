import { createServer } from "node:http";
import { parse } from "node:url";
import next from "next";
import { WebSocketServer } from "ws";
import { mockDeviceStore } from "./src/lib/heater/mock-device-store";

const dev = process.env.NODE_ENV !== "production";
const hostname = process.env.HOST ?? "0.0.0.0";
const port = Number(process.env.PORT ?? 3000);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

async function start() {
  await app.prepare();

  const server = createServer((request, response) => {
    const parsedUrl = parse(request.url ?? "/", true);
    handle(request, response, parsedUrl);
  });

  const wsServer = new WebSocketServer({ noServer: true });

  wsServer.on("connection", (socket) => {
    const unsubscribe = mockDeviceStore.subscribe((status) => {
      if (socket.readyState === socket.OPEN) {
        socket.send(JSON.stringify({ type: "status", status }));
      }
    });

    socket.send(
      JSON.stringify({ type: "status", status: mockDeviceStore.getStatus() }),
    );

    socket.on("close", unsubscribe);
  });

  server.on("upgrade", (request, socket, head) => {
    if (!(request.url ?? "").startsWith("/ws")) {
      socket.destroy();
      return;
    }

    wsServer.handleUpgrade(request, socket, head, (client) => {
      wsServer.emit("connection", client, request);
    });
  });

  server.listen(port, hostname, () => {
    console.log(
      `> Heater dashboard ready on http://${hostname === "0.0.0.0" ? "localhost" : hostname}:${port}`,
    );
  });
}

void start();
