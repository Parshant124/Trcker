# Watchlist — milestone 1
Local single-user MERN foundation. Requires Node.js 22.12+ and npm.

From the project root in PowerShell:

```powershell
npm install
Copy-Item server/.env.example server/.env
npm run dev:server
```

In a second terminal: `npm run dev:client`. Open the URL printed by Vite (normally http://localhost:5173). The API listens on loopback port 5000. If changing the API port, also change the Vite proxy.

Optional: fill MONGODB_URI in server/.env with your Atlas connection string, using a dedicated database user and your own IP allowlist. Restart the server. Never commit .env. Without the URI the health endpoint reports not configured. No TMDB or Ollama requests are made yet.

Checks: `npm test`, `npm run build`. This milestone includes navigation and a health check only. Library models, discovery, tracking and AI are future milestones. Qwen3 8B is the chosen local model. No rewatch history; unique watched durations only.
