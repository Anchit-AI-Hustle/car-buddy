#!/usr/bin/env node
/**
 * Car Buddy Wi-Fi ELM327 Bridge (Zero-dependency Node.js)
 * Bridges any standard Wi-Fi ELM327 OBD-II dongle (TCP 192.168.0.10:35000)
 * to https://car-buddy.anchit-tandon.com over HTTP with CORS + Private Network Access headers.
 *
 * Usage:
 *   1. Connect your laptop/device to your Wi-Fi ELM327 adapter's Wi-Fi network (e.g. WiFi_OBDII)
 *   2. Run: node scripts/wifi-obd-bridge.mjs
 *   3. In Car Buddy (/setup), enter http://127.0.0.1:8765 and click Connect Wi-Fi
 */
import http from "node:http";
import net from "node:net";

const OBD_HOST = process.env.OBD_HOST || "192.168.0.10";
const OBD_PORT = Number(process.env.OBD_PORT || 35000);
const LISTEN_PORT = Number(process.env.PORT || 8765);

let socket = null;
let rxBuffer = "";
let queue = Promise.resolve();

function ensureSocket() {
  if (socket && !socket.destroyed) return Promise.resolve(socket);
  return new Promise((resolve, reject) => {
    const s = net.createConnection({ host: OBD_HOST, port: OBD_PORT }, () => {
      socket = s;
      rxBuffer = "";
      resolve(s);
    });
    s.setTimeout(5000);
    s.on("error", (err) => {
      if (socket === s) socket = null;
      reject(err);
    });
    s.on("close", () => {
      if (socket === s) socket = null;
    });
  });
}

function sendObd(cmd) {
  const task = queue.then(async () => {
    const s = await ensureSocket();
    return new Promise((resolve, reject) => {
      rxBuffer = "";
      const timer = setTimeout(() => {
        s.removeListener("data", onData);
        resolve(rxBuffer.trim() || "NO DATA");
      }, 4500);

      function onData(chunk) {
        rxBuffer += chunk.toString("utf8");
        if (rxBuffer.includes(">")) {
          clearTimeout(timer);
          s.removeListener("data", onData);
          const out = rxBuffer.slice(0, rxBuffer.indexOf(">")).trim();
          rxBuffer = "";
          resolve(out);
        }
      }

      s.on("data", onData);
      s.write(`${cmd.trim()}\r`, (err) => {
        if (err) {
          clearTimeout(timer);
          s.removeListener("data", onData);
          reject(err);
        }
      });
    });
  });
  queue = task.catch(() => undefined);
  return task;
}

const server = http.createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "*");
  res.setHeader("Access-Control-Allow-Private-Network", "true");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  const url = new URL(req.url || "/", `http://127.0.0.1:${LISTEN_PORT}`);
  if (url.pathname === "/cmd") {
    const q = (url.searchParams.get("q") || "").trim();
    if (!q) {
      res.writeHead(400, { "Content-Type": "text/plain" });
      res.end("Missing ?q= command");
      return;
    }
    try {
      const reply = await sendObd(q);
      res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
      res.end(reply);
    } catch (err) {
      res.writeHead(502, { "Content-Type": "text/plain" });
      res.end(`OBD TCP error (${OBD_HOST}:${OBD_PORT}): ${err.message}`);
    }
    return;
  }

  res.writeHead(200, { "Content-Type": "text/plain" });
  res.end(`Car Buddy Wi-Fi OBD Bridge active -> ${OBD_HOST}:${OBD_PORT}\n`);
});

server.listen(LISTEN_PORT, "0.0.0.0", () => {
  console.log(
    `[Car Buddy Wi-Fi Bridge] Listening on http://127.0.0.1:${LISTEN_PORT} -> ELM327 TCP ${OBD_HOST}:${OBD_PORT}`
  );
});
