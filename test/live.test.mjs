// Runs against the live site. Skip with SKIP_LIVE=1 when offline.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createClient, DavidCelekliError } from "../index.mjs";

const live = { skip: process.env.SKIP_LIVE === "1" };
const api = createClient();

test("links include the site, GitHub and the wiki", live, async () => {
  const { links } = await api.links();
  const ids = links.map((l) => l.id);
  for (const id of ["website", "github-profile", "wiki"]) assert.ok(ids.includes(id), id);
});

test("an unknown project is a problem+json 404", live, async () => {
  await assert.rejects(api.project("no-such-project"), (e) => e instanceof DavidCelekliError && e.status === 404 && e.code === "not_found");
});

test("the stdio MCP server lists tools", live, async () => {
  const child = spawn(process.execPath, [new URL("../bin/cli.mjs", import.meta.url).pathname, "mcp", "profile"]);
  let buf = "";
  child.stdout.on("data", (d) => { buf += d; });
  child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "0" } } }) + "\n");
  child.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");
  child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" }) + "\n");
  child.stdin.end();
  await new Promise((r) => child.on("close", r));
  const replies = buf.trim().split("\n").map((l) => JSON.parse(l));
  const list = replies.find((r) => r.id === 2);
  assert.ok(list.result.tools.some((t) => t.name === "find_david_celekli"));
});

test("CLI usage errors exit 2 with JSON on stderr", async () => {
  const child = spawn(process.execPath, [new URL("../bin/cli.mjs", import.meta.url).pathname, "nonsense"]);
  let err = ""; child.stderr.on("data", (d) => { err += d; });
  const code = await new Promise((r) => child.on("close", r));
  assert.equal(code, 2);
  assert.equal(JSON.parse(err).error.code, "usage");
});
