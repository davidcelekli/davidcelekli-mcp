#!/usr/bin/env node
// davidcelekli-mcp: an MCP server over stdio (default) and a small CLI for davidcelekli.com.
//   davidcelekli-mcp                 stdio MCP server for the profile tools
//   davidcelekli-mcp mcp docs        stdio MCP server for the RevOps wiki and skills tools
//   davidcelekli-mcp mcp revops      stdio MCP server for the RevOps calculators and simulations
//   davidcelekli-mcp <command> ...   one JSON document on stdout; errors as JSON on stderr, exit 1 (usage 2)
// The stdio server forwards each JSON-RPC message to the hosted Streamable HTTP server at
// https://davidcelekli.com/mcp/<server>, so the tools are always the live ones.
import { createInterface } from "node:readline";
import { createClient, BASE } from "../index.mjs";

const HELP = `davidcelekli-mcp: MCP server and CLI for davidcelekli.com (read-only, no key)

Usage:
  davidcelekli-mcp [mcp [profile|docs|revops]]  run an MCP server over stdio (default: profile)
  davidcelekli-mcp links                  where to find David M. Celekli online
  davidcelekli-mcp profile | results | repos | contributions | contact
  davidcelekli-mcp career [company]
  davidcelekli-mcp projects [query]       davidcelekli-mcp project <slug>
  davidcelekli-mcp wiki search <query>    davidcelekli-mcp wiki page <path>    davidcelekli-mcp wiki sections
  davidcelekli-mcp skills [query]         davidcelekli-mcp skill <name>
  davidcelekli-mcp metrics [query]        davidcelekli-mcp metric <name>       davidcelekli-mcp failure-mode <id>
  davidcelekli-mcp health <symptom>       RevOps health check from a symptom in plain words
  davidcelekli-mcp run <tool> '<json>'    run a RevOps calculator or simulation, e.g.
                                          run calc_magic_number '{"net_new_arr":900000,"prior_quarter_sm":1000000}'
  davidcelekli-mcp ask <question>
  davidcelekli-mcp --version | --help

Docs: ${BASE}/developers`;

const [cmd, ...rest] = process.argv.slice(2);
const out = (v) => process.stdout.write(JSON.stringify(v, null, 2) + "\n");
const fail = (code, message, exit = 1) => { process.stderr.write(JSON.stringify({ error: { code, message } }) + "\n"); process.exit(exit); };
const need = (v, what) => v || fail("usage", `Missing ${what}. Run davidcelekli-mcp --help.`, 2);

async function stdioServer(server) {
  if (!["profile", "docs", "revops"].includes(server)) fail("usage", "The MCP server is profile, docs or revops.", 2);
  const url = `${BASE}/mcp/${server}`;
  let version = null;
  const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
  const pending = new Set();
  for await (const line of rl) {
    if (!line.trim()) continue;
    const job = (async () => {
      let msg;
      try { msg = JSON.parse(line); } catch { return process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }) + "\n"); }
      try {
        const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream", ...(version ? { "MCP-Protocol-Version": version } : {}) }, body: line });
        if (res.status === 202) return;   // notification accepted
        const text = await res.text();
        if (msg?.method === "initialize") { try { version = JSON.parse(text)?.result?.protocolVersion || null; } catch {} }
        process.stdout.write(text.trim() + "\n");
      } catch (e) {
        if (msg && msg.id !== undefined) process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: msg.id, error: { code: -32603, message: `Could not reach ${url}: ${e.message}` } }) + "\n");
      }
    })();
    pending.add(job); job.finally(() => pending.delete(job));
  }
  await Promise.all(pending);
}

async function main() {
  if (!cmd || cmd === "mcp") return stdioServer(rest[0] || "profile");
  if (cmd === "--help" || cmd === "-h" || cmd === "help") return console.log(HELP);
  if (cmd === "--version" || cmd === "-v") return console.log("1.1.0");
  const api = createClient();
  const q = rest.join(" ").trim();
  switch (cmd) {
    case "links": return out(await api.links());
    case "profile": return out(await api.profile());
    case "results": return out(await api.results());
    case "repos": return out(await api.repos());
    case "contributions": return out(await api.contributions());
    case "contact": return out(await api.contact());
    case "career": return out(await api.career({ company: q || undefined }));
    case "projects": return out(await api.projects({ query: q || undefined }));
    case "project": return out(await api.project(need(rest[0], "a project slug")));
    case "skills": return out(await api.skills({ query: q || undefined }));
    case "skill": return out(await api.skill(need(rest[0], "a skill name")));
    case "ask": return out(await api.ask(need(q, "a question")));
    case "metrics": return out(await api.metrics({ q: q || undefined }));
    case "metric": return out(await api.metric(need(q, "a metric name")));
    case "failure-mode": return out(await api.failureMode(need(rest[0], "a failure-mode id")));
    case "health": return out(await api.revops("revops_health_check", { symptoms: [need(q, "a symptom")] }));
    case "run": {
      const [tool, ...json] = rest;
      let args;
      try { args = JSON.parse(json.join(" ").trim() || "{}"); } catch { return fail("usage", "The arguments must be one JSON object, in quotes.", 2); }
      return out(await api.revops(need(tool, "a tool name"), args));
    }
    case "wiki": {
      const [sub, ...more] = rest; const arg = more.join(" ").trim();
      if (sub === "search") return out(await api.searchWiki(need(arg, "a search query")));
      if (sub === "page") return out(await api.wikiPage(need(arg, "a wiki path")));
      if (sub === "sections") return out(await api.wikiSections());
      return fail("usage", "wiki takes search, page or sections.", 2);
    }
    default: return fail("usage", `Unknown command "${cmd}". Run davidcelekli-mcp --help.`, 2);
  }
}

main().catch((e) => fail(e.code || "error", e.message));
