#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

function walkFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full));
    } else if (entry.isFile()) {
      const stat = fs.statSync(full);
      out.push({ path: full, size: stat.size });
    }
  }
  return out;
}

function fmtMb(bytes) {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const root = process.cwd();
const targets = [
  { label: "public/", dir: path.join(root, "public") },
  { label: ".next/static/", dir: path.join(root, ".next/static") },
  { label: "portfolio-assets/", dir: path.join(root, "portfolio-assets") },
];

console.log("=== Dittoh Deployment & Asset Storage Audit ===");
for (const target of targets) {
  const files = walkFiles(target.dir).sort((a, b) => b.size - a.size);
  const total = files.reduce((sum, f) => sum + f.size, 0);
  console.log(`\n${target.label}: ${fmtMb(total)} (${files.length} files)`);
  for (const file of files.slice(0, 8)) {
    const rel = path.relative(root, file.path);
    console.log(`  - ${fmtMb(file.size).padStart(9)}  ${rel}`);
  }
}
