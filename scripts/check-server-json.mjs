#!/usr/bin/env node

// Guards the MCP Registry entry. Registry 0.8.2 shipped with no remotes, which
// hid the hosted OAuth server from every registry-fed gallery. This check fails
// the build if that, or a required API key on the npm package, comes back.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const REMOTE_URL = "https://api.nitrosend.com/mcp";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const readJson = (file) => JSON.parse(readFileSync(resolve(root, file), "utf8"));

const server = readJson("server.json");
const pkg = readJson("package.json");

const remotes = Array.isArray(server.remotes) ? server.remotes : [];
assert.ok(
  remotes.some((r) => r?.url === REMOTE_URL && r?.type === "streamable-http"),
  `server.json must list a streamable-http remote at ${REMOTE_URL}`
);

assert.equal(server.name, pkg.mcpName, "server.json name must match package.json mcpName");
assert.equal(server.version, pkg.version, "server.json version must match package.json version");

for (const p of server.packages ?? []) {
  if (p.registryType !== "npm" || p.identifier !== pkg.name) continue;
  assert.equal(p.version, pkg.version, `server.json ${p.identifier} version must match package.json`);
  const apiKey = (p.environmentVariables ?? []).find((v) => v.name === "NITROSEND_API_KEY");
  assert.ok(apiKey, "NITROSEND_API_KEY must stay documented on the npm package");
  assert.equal(
    apiKey.isRequired,
    false,
    "NITROSEND_API_KEY must be optional so registry galleries default to the OAuth remote"
  );
}

console.log(`server.json ok: remote ${REMOTE_URL}, version ${server.version}`);
