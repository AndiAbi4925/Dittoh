import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { findChromeBinary } from "./chrome-finder.mjs";

async function findFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      const port = typeof addr === "object" && addr ? addr.port : 0;
      server.close(() => resolve(port));
    });
    server.on("error", reject);
  });
}

async function waitForDebuggerUrl(port, timeoutMs = 30000, getDiag = () => "") {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    for (const host of ["127.0.0.1", "[::1]"]) {
      try {
        const res = await fetch(`http://${host}:${port}/json/list`);
        if (res.ok) {
          const targets = await res.json();
          const pageTarget = targets.find(
            (t) => t.type === "page" && t.webSocketDebuggerUrl
          );
          if (pageTarget) {
            return pageTarget.webSocketDebuggerUrl;
          }
        }
      } catch {
        // Chrome still booting
      }
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  const diag = getDiag().trim();
  throw new Error(
    `Timed out waiting for Chrome DevTools on port ${port}${diag ? `\nChrome stderr:\n${diag}` : ""}`
  );
}

export async function launchHeadlessChrome() {
  const chromeBin = findChromeBinary();
  const port = await findFreePort();
  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), "dittoh-cdp-"));

  const chromeArgs = [
    "--headless=new",
    "--disable-gpu",
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-background-networking",
    "--disable-extensions",
    "--mute-audio",
    "--window-size=1440,900",
    "--remote-debugging-address=127.0.0.1",
    `--remote-debugging-port=${port}`,
    "--remote-allow-origins=*",
    `--user-data-dir=${profileDir}`,
  ];
  if (process.env.CI) {
    chromeArgs.push(
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage"
    );
  }
  chromeArgs.push("about:blank");

  const proc = spawn(chromeBin, chromeArgs, {
    stdio: ["ignore", "ignore", "pipe"],
    detached: process.platform !== "win32",
  });

  let stderrBuf = "";
  proc.stderr?.on("data", (chunk) => {
    stderrBuf = (stderrBuf + String(chunk)).slice(-2000);
  });

  let ws;
  try {
    const wsUrl = await waitForDebuggerUrl(port, 30000, () => stderrBuf);
    ws = new WebSocket(wsUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener("open", () => resolve(), { once: true });
      ws.addEventListener("error", (err) => reject(err), { once: true });
    });
  } catch (err) {
    proc.kill("SIGKILL");
    fs.rmSync(profileDir, { recursive: true, force: true });
    throw err;
  }

  let seq = 0;
  const pending = new Map();
  const listeners = new Map();

  ws.addEventListener("message", (event) => {
    const msg = JSON.parse(String(event.data));
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject, timer } = pending.get(msg.id);
      clearTimeout(timer);
      pending.delete(msg.id);
      if (msg.error) {
        reject(new Error(`CDP ${msg.error.code}: ${msg.error.message}`));
      } else {
        resolve(msg.result ?? {});
      }
      return;
    }
    if (msg.method && listeners.has(msg.method)) {
      for (const fn of listeners.get(msg.method)) {
        fn(msg.params ?? {});
      }
    }
  });

  function send(method, params = {}, timeoutMs = 20000) {
    const id = ++seq;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error(`CDP timeout calling ${method}`));
      }, timeoutMs);
      pending.set(id, { resolve, reject, timer });
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  function on(method, handler) {
    if (!listeners.has(method)) {
      listeners.set(method, new Set());
    }
    listeners.get(method).add(handler);
    return () => listeners.get(method)?.delete(handler);
  }

  await send("Page.enable");
  await send("Runtime.enable");
  await send("DOM.enable");
  await send("Network.enable");

  async function close() {
    try {
      ws.close();
    } catch {
      // ignore
    }
    try {
      if (process.platform !== "win32" && proc.pid) {
        process.kill(-proc.pid, "SIGTERM");
      } else {
        proc.kill("SIGTERM");
      }
    } catch {
      // process already exited
    }
    await new Promise((r) => setTimeout(r, 150));
    try {
      if (!proc.killed) {
        if (process.platform !== "win32" && proc.pid) {
          process.kill(-proc.pid, "SIGKILL");
        } else {
          proc.kill("SIGKILL");
        }
      }
    } catch {
      // ignore
    }
    fs.rmSync(profileDir, { recursive: true, force: true });
  }

  return { send, on, close };
}
