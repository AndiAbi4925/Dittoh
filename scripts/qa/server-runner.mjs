import { spawn } from "node:child_process";
import net from "node:net";
import path from "node:path";

async function findFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, "127.0.0.1", () => {
      const addr = srv.address();
      const port = typeof addr === "object" && addr ? addr.port : 3099;
      srv.close(() => resolve(port));
    });
    srv.on("error", reject);
  });
}

async function waitForServer(baseUrl, timeoutMs = 25000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${baseUrl}/`);
      if (res.ok) return;
    } catch {
      // booting
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for Dittoh server at ${baseUrl}`);
}

export async function ensureQaServer() {
  if (process.env.QA_BASE_URL) {
    const baseUrl = process.env.QA_BASE_URL.replace(/\/$/, "");
    await waitForServer(baseUrl, 10000);
    return { baseUrl, stop: async () => {} };
  }

  const port = await findFreePort();
  const baseUrl = `http://127.0.0.1:${port}`;
  const nextBin = path.resolve(process.cwd(), "node_modules/next/dist/bin/next");
  const proc = spawn(
    process.execPath,
    [nextBin, "start", "-H", "127.0.0.1", "-p", String(port)],
    {
      stdio: ["ignore", "pipe", "pipe"],
      detached: process.platform !== "win32",
      env: { ...process.env, NODE_ENV: "production" },
    }
  );

  // Always drain stdout so the 64KB Linux pipe buffer never blocks Next.js
  proc.stdout.resume();
  let stderrBuf = "";
  proc.stderr.on("data", (chunk) => {
    if (stderrBuf.length < 16_384) {
      stderrBuf += String(chunk);
    }
  });

  try {
    await waitForServer(baseUrl);
  } catch (err) {
    try {
      if (process.platform !== "win32" && proc.pid) {
        process.kill(-proc.pid, "SIGKILL");
      } else {
        proc.kill("SIGKILL");
      }
    } catch {
      // ignore
    }
    throw new Error(
      `${err instanceof Error ? err.message : String(err)}\n${stderrBuf}`
    );
  }

  async function stop() {
    try {
      if (process.platform !== "win32" && proc.pid) {
        process.kill(-proc.pid, "SIGTERM");
      } else {
        proc.kill("SIGTERM");
      }
    } catch {
      // ignore
    }
    await new Promise((r) => setTimeout(r, 200));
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
  }

  return { baseUrl, stop };
}
