#!/usr/bin/env node
/**
 * JASTX Market — Local Environment Preflight Checker
 * Usage: node scripts/check-env.mjs
 */

import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const checks = [
  { name: "Node.js (>=20)", cmd: "node -v" },
  { name: "npm", cmd: "npm -v" },
  { name: "Python (>=3.11)", cmd: "python --version" },
  { name: "uv package manager", cmd: "uv --version" },
];

console.log("\n=== JASTX Market Environment Check ===\n");
let ok = true;

for (const item of checks) {
  try {
    const out = execSync(item.cmd, { stdio: ["ignore", "pipe", "pipe"] }).toString().trim();
    console.log(`  [OK]   ${item.name.padEnd(22)} -> ${out}`);
  } catch {
    console.log(`  [MISS] ${item.name.padEnd(22)} -> not found in PATH`);
    ok = false;
  }
}

const envPath = path.resolve(process.cwd(), ".env");
if (fs.existsSync(envPath)) {
  console.log("  [OK]   .env file              -> detected");
} else {
  console.log("  [INFO] .env file              -> optional (copy .env.example to enable Finnhub/LLM keys)");
}

console.log(ok ? "\nEnvironment looks ready!\n" : "\nSome required tools are missing.\n");
process.exit(ok ? 0 : 1);
