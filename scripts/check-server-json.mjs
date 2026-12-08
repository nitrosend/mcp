#!/usr/bin/env node

// Guards the MCP Registry entry. Registry 0.8.2 shipped with no remotes, which
// hid the hosted OAuth server from every registry-fed gallery. This check fails
// the build if that, or a required credential on the npm package, comes back.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const REMOTE_URL = "https://api.nitrosend.com/mcp";
// server.schema.json (2025-12-11) caps description at 100 characters; the
// registry rejects longer ones at publish time, after npm is already published.
const DESCRIPTION_MAX = 100;
const CREDENTIAL_VARS = ["NITROSEND_API_KEY", "NITROSEND_BEARER_TOKEN"];

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const readJson = (file) => JSON.parse(readFileSync(resolve(root, file), "utf8"));
const nonEmpty = (value, label) =>
  assert.ok(typeof value === "string" && value.trim() !== "", `${label} must be a non-empty string`);

const server = readJson("server.json");
const pkg = readJson("package.json");

nonEmpty(server.name, "server.json name");
nonEmpty(server.version, "server.json version");
nonEmpty(pkg.mcpName, "package.json mcpName");
nonEmpty(pkg.version, "package.json version");
assert.equal(server.name, pkg.mcpName, "server.json name must match package.json mcpName");
assert.equal(server.version, pkg.version, "server.json version must match package.json version");

nonEmpty(server.description, "server.json description");
assert.ok(
  server.description.length <= DESCRIPTION_MAX,
  `server.json description is ${server.description.length} characters; the registry allows ${DESCRIPTION_MAX}`
);

const remotes = Array.isArray(server.remotes) ? server.remotes : [];
const remote = remotes.find((r) => r?.url === REMOTE_URL && r?.type === "streamable-http");
assert.ok(remote, `server.json must list a streamable-http remote at ${REMOTE_URL}`);
// A required header (for example Authorization) would make galleries ask for a
// credential instead of letting the client run OAuth against the remote.
const requiredHeaders = (remote.headers ?? []).filter((h) => h?.isRequired === true);
assert.equal(
  requiredHeaders.length,
  0,
  `the hosted remote must not require headers (found: ${requiredHeaders.map((h) => h.name).join(", ")})`
);

const npmPackages = (server.packages ?? []).filter(
  (p) => p?.registryType === "npm" && p?.identifier === pkg.name
);
assert.equal(npmPackages.length, 1, `server.json must list ${pkg.name} exactly once as an npm package`);

const [npmPackage] = npmPackages;
assert.equal(npmPackage.version, pkg.version, `server.json ${pkg.name} version must match package.json`);
const envVars = npmPackage.environmentVariables ?? [];
for (const name of CREDENTIAL_VARS) {
  const envVar = envVars.find((v) => v?.name === name);
  assert.ok(envVar, `${name} must stay documented on the npm package`);
  assert.equal(
    envVar.isRequired,
    false,
    `${name} must be optional: the stdio bridge accepts either ${CREDENTIAL_VARS.join(" or ")}`
  );
}

console.log(`server.json ok: remote ${REMOTE_URL}, version ${server.version}`);
