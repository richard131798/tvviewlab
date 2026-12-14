# TVViewLab

Visualize true 1:1 living room TV scale, THX 40° / SMPTE 30° viewing cones, and optimal eye-level mount height before buying a 55

**Live Web App:** [https://tvviewlab.com/](https://tvviewlab.com/)

## Key Highlights
- **Free & Browser-First**: Runs directly in the browser with zero signup required.
- **Fast Edge Delivery**: Built with Astro static generation and Cloudflare Workers.
- **Read-Only MCP Server**: Exposes a public Streamable HTTP Model Context Protocol endpoint at `https://tvviewlab.com/mcp` (server card: `https://tvviewlab.com/mcp/server-card`).
- **Multilingual Coverage**: Includes localized routes (`/ja/`, `/de/`).

## Local Development
```bash
npm install
npm run dev
npm run build
```

## Configuration
Copy `wrangler.toml` / `wrangler.jsonc` placeholders (`YOUR_CLOUDFLARE_ACCOUNT_ID`, `YOUR_D1_DATABASE_ID`) to your own Cloudflare account before deploying.

---
Website: https://tvviewlab.com/
