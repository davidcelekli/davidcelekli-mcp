# davidcelekli-mcp

MCP server, CLI and JavaScript SDK for [davidcelekli.com](https://davidcelekli.com): David M. Celekli's career, results, projects and open-source work, plus the open-source [RevOps wiki](https://davidcelekli.com/wiki/) and [RevOps agent skills](https://github.com/davidcelekli/davidc-revops). Everything is read-only and free, with no account or key.

## Use the hosted MCP servers (nothing to install)

| Server | Address |
| --- | --- |
| Profile: where to find David, career, results, projects, repos, contributions | `https://davidcelekli.com/mcp/profile` |
| Docs: search and read the RevOps wiki and skills | `https://davidcelekli.com/mcp/docs` |

```bash
claude mcp add --transport http davidcelekli-profile https://davidcelekli.com/mcp/profile
claude mcp add --transport http davidcelekli-docs https://davidcelekli.com/mcp/docs
```

## Or run it over stdio

For clients that only start local servers:

```json
{
  "mcpServers": {
    "davidcelekli-profile": { "command": "npx", "args": ["-y", "davidcelekli-mcp"] },
    "davidcelekli-docs": { "command": "npx", "args": ["-y", "davidcelekli-mcp", "mcp", "docs"] }
  }
}
```

The stdio server forwards each message to the hosted server, so its tools are always the live ones.

## CLI

Install it from [npm](https://www.npmjs.com/package/davidcelekli-mcp) or Homebrew, or run it once with `npx`:

```bash
npm install -g davidcelekli-mcp
brew tap davidcelekli/tap && brew trust davidcelekli/tap && brew install davidcelekli-mcp
npx -y davidcelekli-mcp --help
```

Each command prints one JSON document. Errors go to stderr as JSON; usage errors exit 2, others 1.

```bash
davidcelekli-mcp links
davidcelekli-mcp career workday
davidcelekli-mcp projects forecast
davidcelekli-mcp wiki search net revenue retention
davidcelekli-mcp wiki page metrics/arr-bridge
davidcelekli-mcp skill revops-deal-desk
davidcelekli-mcp ask "what did David do at People Data Labs?"
```

## SDK

```js
import { createClient } from "davidcelekli-mcp";

const api = createClient();
const { roles } = await api.career({ company: "workday" });
const { results } = await api.searchWiki("net revenue retention", { limit: 3 });
```

Methods: `links`, `profile`, `career`, `results`, `projects`, `project`, `repos`, `contributions`, `searchWiki`, `wikiSections`, `wikiPage`, `skills`, `skill`, `contact`, `ask`. Errors throw `DavidCelekliError` with the API's `status`, `code` and `detail`. The API itself is described by [OpenAPI](https://davidcelekli.com/api/v1/openapi.json); full docs at [davidcelekli.com/developers](https://davidcelekli.com/developers).

## Plugin

This repo is also a Claude Code plugin that adds both hosted servers:

```bash
claude plugin marketplace add davidcelekli/davidcelekli-mcp
claude plugin install davidcelekli@davidcelekli-mcp
```

## Development

```bash
npm test            # runs against the live site; SKIP_LIVE=1 to skip network tests
```

No dependencies. Node 18 or later. MIT licence.
