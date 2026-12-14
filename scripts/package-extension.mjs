#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import JSZip from "jszip";

const root = process.cwd();
const extDir = path.join(root, "extension");
const outDir = path.join(root, ".qa-artifacts");
const outZip = path.join(outDir, "dittoh-chrome-extension.zip");

function addDirToZip(zip, baseDir, currentDir) {
  for (const entry of fs.readdirSync(currentDir, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    const full = path.join(currentDir, entry.name);
    const rel = path.relative(baseDir, full);
    if (entry.isDirectory()) {
      addDirToZip(zip, baseDir, full);
    } else if (entry.isFile()) {
      zip.file(rel, fs.readFileSync(full));
    }
  }
}

async function main() {
  if (!fs.existsSync(path.join(extDir, "manifest.json"))) {
    throw new Error("extension/manifest.json not found.");
  }
  const zip = new JSZip();
  addDirToZip(zip, extDir, extDir);
  fs.mkdirSync(outDir, { recursive: true });
  const buf = await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
  fs.writeFileSync(outZip, buf);
  console.log(
    `Packed Dittoh MV3 Chrome Extension -> ${outZip} (${(buf.byteLength / 1024).toFixed(1)} KB)`
  );
}

main().catch((err) => {
  console.error("pack-extension failed:", err);
  process.exit(1);
});
