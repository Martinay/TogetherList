# 📋 TogetherList

**Real-time collaborative lists without the sign-up friction.**

🌐 **[Try it live → togetherlist.eu](https://togetherlist.eu)** -- Under development

A modern micro-SaaS application enabling instant shared lists for shopping, tasks, or any collaborative needs—no authentication required. Share a link and start collaborating in seconds.

---

## ✨ Key Features

- **🔗 Instant Sharing** — Create a list, share the link, collaborate immediately
- **⚡ Real-time Sync** — Changes appear instantly across all participants
- **🎭 Simple Identity** — Just enter your display name, no sign-up needed
- **📱 Mobile-First** — Responsive design that works beautifully on any device
- **🤖 MCP Server for AI** — Built-in Model Context Protocol HTTP/SSE endpoint for AI assistants (Claude, Cursor, Antigravity)

---

## 🤖 Model Context Protocol (MCP) Server

TogetherList provides a built-in MCP server accessible over HTTP, allowing AI assistants to manage lists and items.

### Endpoints
- **SSE Transport**: `GET /api/v1/mcp/sse` (and alias `/mcp/sse`)
- **Message Transport**: `POST /api/v1/mcp/messages` (and alias `/mcp/messages`)
- **Direct JSON-RPC**: `POST /api/v1/mcp` (and alias `/mcp`)

### Supported Tools
- `create_list` — Create a new shared list with creator and participants
- `get_list` — Retrieve full current state of a list
- `rename_list` — Rename a shared list
- `add_item` — Add an item to a list
- `complete_item` — Toggle completion status of an item
- `assign_item` — Assign an item to participant(s)
- `update_item_title` — Edit item title
- `update_item_description` — Edit item description


MCP exposes exactly eight tools. Existing lists are accessible only by known ID through `get_list` or `list://{listId}`. MCP does not enumerate stored lists: `list_lists` is unregistered and rejected, and `resources/list` returns no list instances.

### Client Configuration (e.g. Cursor / Claude Desktop)
```json
{
  "mcpServers": {
    "togetherlist": {
      "url": "http://localhost:8080/api/v1/mcp/sse"
    }
  }
}
```

---


## 🏗️ Technical Highlights

| Layer | Technology | Why |
|-------|------------|-----|
| **Frontend** | React + Vite + TypeScript | Fast builds, excellent DX, tree-shaking for <200KB bundles |
| **Backend** | Go 1.27.5 (stdlib) | Minimal dependencies, predictable performance, easy containerization |
| **Architecture** | Event Sourcing | Full audit trail, time-travel debugging, conflict-free collaboration |
| **Infrastructure** | Azure Container Apps + Bicep | Infrastructure as Code, auto-scaling, managed SSL |
| **CI/CD** | GitHub Actions | Automated testing, security scanning, containerized deployments |

---

## 🎯 Architecture Decisions

Decision-making is documented through Architecture Decision Records (ADRs) in `docs/adr/`.

## 📚 Documentation

- `docs/vision.md` — Product vision and direction
- `docs/requirements/` — Functional requirements (EARS format)
- `docs/tasks/` — Implementation tasks and execution units
- `docs/adr/` — Architecture Decision Records
- `docs/CICD_SETUP.md` — CI/CD setup and pipeline notes
- `docs/ssl-setup.md` — TLS/SSL setup notes

---

## 🚀 Quick Start

Use Go **1.27.5** for backend development, matching `backend/go.mod`, CI, and the Docker build stage. Check your toolchain with `go version` before running backend commands.

```bash
# Frontend
cd frontend && bun install && bun run dev

# Backend
cd backend && go run ./cmd/server
```

Run backend checks from `backend/` with Go 1.27.5:

```bash
go test ./...
go test -race ./...
go vet ./...
go build ./...
```

---

## 📁 Project Structure

```
├── frontend/          # React + Vite SPA
├── backend/           # Go HTTP server with event sourcing
├── infra/             # Azure Bicep IaC modules
├── docs/
│   ├── adr/           # Architecture Decision Records
│   └── requirements/  # EARS-syntax specifications
└── .github/workflows/ # CI/CD pipeline
```

## End-to-end testing

Run `bun run test:e2e:run` from `frontend/` to build and test the real production frontend, Go backend and isolated JSONL storage. See the [feature coverage inventory](docs/e2e-coverage.md) for browser installation, exact commands, failure artifacts and coverage limits. PR and main CI run the suite twice. New user-facing behavior must include real E2E scenarios and update the inventory; see [contributor rules](CONTRIBUTING.md).

## Public contact details at build time

The imprint (`/imprint`) and privacy notice (`/privacy`) share two public Vite values. For local builds place them in ignored `frontend/.env.local` and restart Vite or rebuild.

```dotenv
VITE_IMPRINT_EMAIL=info@example.org
VITE_IMPRINT_ADDRESS="Vorname Nachname|Straße Hausnummer|PLZ Ort|Deutschland"
```

Omit the address for an email-only preview. Neither field has a default. Missing or blank values are omitted. Use a single line with pipes between address lines. GitHub Actions reads repository **Variables → Actions** with the same names. For a manual Docker build, export both values and use `docker build --build-arg VITE_IMPRINT_EMAIL --build-arg VITE_IMPRINT_ADDRESS .`.

These values are public in the bundle and can persist in older images and offline caches. Never put secrets here. Changing Container Apps runtime settings alone has no effect. Rebuild and deploy. Before public launch verify the mailbox, provider name and service address, legal bases, actual hosting region, transfer safeguards and log/backup retention. The detailed policy is German or English, with English used for other locales.
