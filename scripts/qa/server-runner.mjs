import { spawn } from "node:child_process";
import net from "node:net";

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
      const res = await fetch(`${baseUrl}/api/health`);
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
  const proc = spawn("npx", ["next", "start", "-H", "127.0.0.1", "-p", String(port)], {
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, NODE_ENV: "production" },
  });

  let stderrBuf = "";
  proc.stderr.on("data", (chunk) => {
    stderrBuf += String(chunk);
  });

  try {
    await waitForServer(baseUrl);
  } catch (err) {
    proc.kill("SIGKILL");
    throw new Error(
      `${err instanceof Error ? err.message : String(err)}\n${stderrBuf}`
    );
  }

  async function stop() {
    proc.kill("SIGTERM");
    await new Promise((r) => setTimeout(r, 200));
    if (!proc.killed) {
      proc.kill("SIGKILL");
    }
  }

  return { baseUrl, stop };
}
