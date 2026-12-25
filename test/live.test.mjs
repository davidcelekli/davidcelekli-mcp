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

test("the stdio MCP server forwards to the revops server", live, async () => {
  const child = spawn(process.execPath, [new URL("../bin/cli.mjs", import.meta.url).pathname, "mcp", "revops"]);
  let buf = "";
  child.stdout.on("data", (d) => { buf += d; });
  child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "calc_magic_number", arguments: { net_new_arr: 900000, prior_quarter_sm: 1000000 } } }) + "\n");
  child.stdin.end();
  await new Promise((r) => child.on("close", r));
  const reply = JSON.parse(buf.trim().split("\n")[0]);
  assert.equal(reply.result.structuredContent.results[0].value, 0.9);
});

test("the SDK runs a RevOps calculator and reads a metric", live, async () => {
  const r = await api.revops("calc_rule_of_40", { growth_pct: 30, profit_margin_pct: 15 });
  assert.equal(r.results[0].value, 45);
  assert.equal((await api.metric("NRR")).slug, "net-revenue-retention");
  await assert.rejects(api.revops("calc_runway", { cash: 1 }), (e) => e instanceof DavidCelekliError && e.status === 400);
});

test("CLI usage errors exit 2 with JSON on stderr", async () => {
  const child = spawn(process.execPath, [new URL("../bin/cli.mjs", import.meta.url).pathname, "nonsense"]);
  let err = ""; child.stderr.on("data", (d) => { err += d; });
  const code = await new Promise((r) => child.on("close", r));
  assert.equal(code, 2);
  assert.equal(JSON.parse(err).error.code, "usage");
});
