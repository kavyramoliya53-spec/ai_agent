# AgentFlow AI: Intelligent AI Agent

An AI agent that does more than chat. For every message it:

**Understand Task → Decide Action → Use Tool → Process Result → Respond**

and shows each stage, with its real status and duration, on screen.

## 1. Features
- Agent chat with live five-stage execution panel
- Tools: Calculator, Weather, Web Search, Date & Time, Currency Converter
- Gemini-based decisions as JSON, validated on the backend
- Demo Mode that needs no API key
- Dashboard, Tools page, Task History (search, filter, delete), Settings
- Light and dark theme, mobile friendly
- Input validation, rate limiting, CORS, timeouts, no `eval()`

## 2. Technology stack
| Part | Used |
|---|---|
| Frontend | React, Vite, React Router DOM, Lucide React, plain CSS |
| Backend | Node.js, Express |
| AI | Google Gemini REST API |
| Data APIs | Open-Meteo (weather), ExchangeRate-API (currency), Tavily or Wikipedia (search) |
| Storage | localStorage (chats, preferences), JSON file or MongoDB (history) |

## 3. Architecture (in simple words)
```
Browser (React)
   |  POST /api/agent/execute
   v
Express backend
   routes -> controller -> agentService
                              |-- 1,2  decisionEngine  (Gemini, or ruleEngine in Demo Mode)
                              |-- 3    toolRegistry -> one tool file -> outside API
                              |-- 4    checks the tool output
                              |-- 5    responseService (Gemini, or a template)
                              '-- saves the run in historyStore
```
The backend sends one line of JSON each time a stage changes, so the panel updates live.
API keys stay on the backend. The browser never receives them.

## 4. Folder structure
```
agentflow-ai/
  backend/
    server.js            starts the server
    app.js               Express setup (CORS, rate limit, routes)
    api/index.js         Vercel entry point
    config/              env.js, ai.js (Gemini)
    routes/              agentRoutes.js, toolRoutes.js
    controllers/         agentController.js, toolController.js
    services/            agentService, decisionEngine, ruleEngine, responseService, historyStore
    tools/               calculator, weather, webSearch, dateTime, currency, geocode, toolRegistry
    middleware/          errorHandler.js
    utils/               http.js, validation.js
    tests/               agent.test.js, live.test.js
  frontend/
    index.html, vite.config.js
    src/
      components/        Sidebar, Header, StatCard, ChatMessage, ChatInput, ExecutionSteps, ToolCard, Loading
      pages/             Dashboard, AgentChat, Tools, History, Settings
      services/          api.js, format.js, useFetch.js
      context/           AgentContext.jsx
      styles/            global.css
      App.jsx, main.jsx
```

## 5. Installation (Windows + VS Code)
1. Install **Node.js LTS** (version 22 or newer is a good choice) from https://nodejs.org.
2. Unzip the project and open the `agentflow-ai` folder in VS Code.
3. Open a terminal: **Terminal > New Terminal**.

If PowerShell says "running scripts is disabled", choose **Command Prompt** from the terminal's drop-down, or type `npm.cmd` instead of `npm`.

### Backend setup (terminal 1)
```
cd backend
npm install
copy .env.example .env
npm run dev
```
You should see `AgentFlow API running on http://localhost:5000`.

### Frontend setup (terminal 2)
```
cd frontend
npm install
npm run dev
```
Open http://localhost:5173.

All dependencies are listed in the two `package.json` files, so `npm install` gets everything.

## 6. Gemini API setup
1. Go to https://aistudio.google.com/apikey and create a key.
2. Open `backend/.env` and set `GEMINI_API_KEY=your_key`.
3. Stop the backend (Ctrl+C) and run `npm run dev` again.
4. In the app: **Settings > Test connection**. You can pick another model from the list.

The default model is `gemini-3.8-flash`. Model names change often, so use the list if it stops working.
Check current free-tier limits and terms in AI Studio. Google may use free-tier prompts to improve its products, so do not type private data.

## 7. Environment variables
| File | Variable | Needed? | Meaning |
|---|---|---|---|
| backend/.env | `PORT` | No | Default 5000 |
| backend/.env | `CLIENT_ORIGIN` | For deployment | Frontend address allowed by CORS (comma separated) |
| backend/.env | `GEMINI_API_KEY` | For Live Mode | Gemini key |
| backend/.env | `GEMINI_MODEL` | No | Model name |
| backend/.env | `TAVILY_API_KEY` | No | Full web search. Without it, Wikipedia is used |
| backend/.env | `MONGODB_URI` | No | Permanent history in MongoDB |
| frontend/.env | `VITE_API_URL` | Only deployment | Backend address |

Never commit `.env` files. `.gitignore` already excludes them.

## 8. Demo Mode
Demo Mode is on when there is no Gemini key, or when you switch it on in Settings.

| Part | Demo Mode behaviour |
|---|---|
| Understanding and tool choice | Rules (keywords and patterns) |
| Calculator, Date & Time | Real |
| Weather | **Sample numbers, marked "Simulated"** |
| Currency, Web Search | Real free APIs (need internet, shows an error if they fail) |
| General questions | A few prepared answers, marked "Simulated" |

## 9. How the agent works
1. **Understand**: `decisionEngine.js` asks Gemini for JSON such as
   `{"intent":"calculation","toolRequired":true,"tool":"calculator","parameters":{"expression":"250 * 45"}}`
2. **Decide**: the backend checks the tool exists and is enabled, then `validate()` checks the parameters.
3. **Use tool**: `execute()` runs on the server.
4. **Process**: the output is checked before it is used.
5. **Respond**: Gemini writes the answer from the tool output. If Gemini fails here, a template is used and the step shows a warning.

If Gemini fails at step 1, the rules take over and the step says so. A failed tool is shown as **Failed**, and later stages as **Skipped**.

### Adding a tool
Create `backend/tools/myTool.js` with `name, label, icon, description, parameters, provider, validate, execute, describe`,
then add it to `toolRegistry.js`. Gemini learns about it automatically. For Demo Mode also add a rule in `ruleEngine.js`,
and add its name to `TOOL_LABELS` in `frontend/src/services/format.js`.

## 10. API documentation
All replies are JSON: `{ "success": true, "data": ... }` or `{ "success": false, "error": "..." }`.
Send an `x-client-id` header (8 to 64 letters, numbers or dashes) to keep history separate.

| Method and path | Purpose |
|---|---|
| `POST /api/agent/chat` | Run the agent, reply once |
| `POST /api/agent/execute` | Run the agent, stream stages (one JSON object per line) |
| `GET /api/agent/history` | List runs |
| `DELETE /api/agent/history` | Delete all, or one with `?id=` |
| `GET /api/tools` | Tools with usage counts |
| `GET /api/tools/status` | Tool providers |
| `GET /api/health` | Server status. `?check=ai` tests the Gemini key |

Body for the two POST routes:
```json
{ "message": "Convert 100 USD to INR", "demoMode": false, "model": "", "disabledTools": [], "timezone": "Asia/Kolkata", "history": [] }
```
Codes: 400 bad input, 404 not found, 429 too many requests, 500 server error, 503 database unavailable.
A task that runs but fails returns HTTP 200 with `success: false` and the failed stages in `data`.

## 11. Testing
```
cd backend
npm test
```
The tests need no keys and no internet (outside services are faked for Live Mode).

Manual checklist:
1. `Calculate 250 * 45` gives 11,250.
2. `What is the current date and time?`
3. `Find the weather in Ahmedabad`
4. `Search for information about React.js` shows source links.
5. `Explain what artificial intelligence is`
6. `Convert 100 USD to INR`
7. `Calculate 5 / 0` shows stage 3 as Failed.
8. Turn a tool off on the Tools page and try it.

## 12. Troubleshooting
| Problem | Fix |
|---|---|
| "Backend offline" | Start the backend in a second terminal |
| `EADDRINUSE` port 5000 | Set `PORT=5001` in `.env` and change both proxy addresses in `vite.config.js` |
| Always Demo Mode | Check the key is in `backend/.env` (not `.env.example`), restart, and turn off the Demo Mode toggle |
| Gemini model not available | Settings > Test connection > pick another model |
| Rate limit message | Wait a minute |
| CORS error after deployment | `CLIENT_ORIGIN` must equal the frontend URL exactly, then redeploy |
| `npm` not recognised | Reinstall Node.js and restart VS Code |

## 13. Deploying to Vercel
Push the project to GitHub, then create **two** Vercel projects from the same repository.

**Backend**
1. New Project > import the repo > Root Directory `backend`.
2. Add environment variables: `GEMINI_API_KEY`, `GEMINI_MODEL`, and `MONGODB_URI` (recommended).
3. Deploy and open `https://your-backend.vercel.app/api/health`.

**Frontend**
1. New Project > same repo > Root Directory `frontend` (preset: Vite).
2. Add `VITE_API_URL=https://your-backend.vercel.app` (no `/api` at the end).
3. Deploy.

**Last step:** in the backend project set `CLIENT_ORIGIN=https://your-frontend.vercel.app` and redeploy.

Notes:
- Without MongoDB, history on Vercel is temporary and can vanish at any time. MongoDB Atlas has a free tier.
- There is no login. `x-client-id` separates browsers but is not security. Anyone who finds your backend URL can use your Gemini quota,
  because CORS does not block scripts and the rate limit counts separately on each serverless instance. Add authentication before sharing widely.

## 14. Current limits
- One tool per message.
- Demo Mode understands simple phrasing only.
