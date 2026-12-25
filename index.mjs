// JavaScript SDK for the davidcelekli.com REST API (https://davidcelekli.com/developers).
// Read-only, no key. Every method returns the parsed JSON body; errors throw DavidCelekliError with the
// API's problem+json fields (status, code, detail).

export const BASE = "https://davidcelekli.com";

export class DavidCelekliError extends Error {
  constructor(problem, status) {
    super(problem?.detail || problem?.title || `HTTP ${status}`);
    this.name = "DavidCelekliError";
    this.status = status;
    this.code = problem?.code || "http_error";
    this.problem = problem;
  }
}

export function createClient({ baseUrl = BASE, fetch: fetchImpl = globalThis.fetch } = {}) {
  const get = async (path, query = {}) => {
    const url = new URL(`/api/v1${path}`, baseUrl);
    for (const [k, v] of Object.entries(query)) if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, String(v));
    const res = await fetchImpl(url, { headers: { Accept: "application/json" } });
    const body = await res.json().catch(() => null);
    if (!res.ok) throw new DavidCelekliError(body, res.status);
    return body;
  };
  const post = async (path, body) => {
    const res = await fetchImpl(new URL(`/api/v1${path}`, baseUrl), { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(body) });
    const out = await res.json().catch(() => null);
    if (!res.ok) throw new DavidCelekliError(out, res.status);
    return out;
  };
  const enc = (s) => String(s).split("/").map(encodeURIComponent).join("/");
  return {
    links: () => get("/links"),
    profile: () => get("/profile"),
    career: ({ company } = {}) => get("/career", { company }),
    results: () => get("/results"),
    projects: ({ query, limit, cursor } = {}) => get("/projects", { query, limit, cursor }),
    project: (slug) => get(`/projects/${enc(slug)}`),
    repos: () => get("/repos"),
    contributions: () => get("/contributions"),
    searchWiki: (q, { type, limit, cursor } = {}) => get("/wiki/search", { q, type, limit, cursor }),
    wikiSections: () => get("/wiki/sections"),
    wikiPage: (path) => get(`/wiki/pages/${enc(path)}`),
    skills: ({ query, limit, cursor } = {}) => get("/skills", { query, limit, cursor }),
    skill: (name) => get(`/skills/${enc(name)}`),
    contact: () => get("/contact"),
    // RevOps calculators and simulations: revops("calc_magic_number", { net_new_arr: 9e5, prior_quarter_sm: 1e6 }).
    revops: (tool, args = {}) => post(`/revops/${enc(tool)}`, args),
    metrics: ({ q, kind, limit, cursor } = {}) => get("/revops/metrics", { q, kind, limit, cursor }),
    metric: (name) => get(`/revops/metrics/${enc(name)}`),
    failureMode: (slug) => get(`/revops/failure-modes/${enc(slug)}`),
    ask: async (text) => {
      const res = await fetchImpl(new URL("/ask", baseUrl), { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ query: { text } }) });
      return res.json();
    },
  };
}
