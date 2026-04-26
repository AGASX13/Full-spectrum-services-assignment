# NFL Mock Draft Simulator

A MERN-style single-page MVP for running a 4-round NFL mock draft. The app uses React on the frontend and Node/Express on the backend. MongoDB is intentionally excluded; draft state is stored in memory.

## Features

- Select 1 user-controlled NFL team from 7 teams
- Run a 4-round draft with 28 total picks
- AI controls the remaining 6 teams
- 30-player draft pool, leaving 2 players undrafted
- Draft board, available players, user team info, current turn indicator, and loading states
- Optional LLM integration through OpenRouter/Groq-compatible chat completions
- Fallback AI behavior when no API key is configured

## Project Structure

```text
client/
  src/
    App.jsx
    api.js
    main.jsx
    styles.css
  package.json

server/
  controllers/
    draftController.js
  data/
    players.json
    teams.json
  routes/
    draftRoutes.js
    healthRoutes.js
  services/
    aiService.js
    draftEngine.js
  index.js
  package.json
```

## Setup

Install dependencies for both apps:

```bash
cd server
npm install

cd ../client
npm install
```

## Environment Variables

Backend env file:

Create `server/.env` from `server/.env.example`.

```env
PORT=5000

LLM_API_KEY=
LLM_BASE_URL=https://openrouter.ai/api/v1
LLM_MODEL=openai/gpt-4o-mini
```

The LLM key is optional. If `LLM_API_KEY` is empty, AI teams fall back to selecting the highest-ranked available player.

For Groq:

```env
LLM_API_KEY=your_groq_api_key
LLM_BASE_URL=https://api.groq.com/openai/v1
LLM_MODEL=llama-3.1-8b-instant
```

Frontend env file:

Create `client/.env` from `client/.env.example` only if you need to change the API URL.

```env
VITE_API_URL=http://localhost:5000
```

## Running The App

Start the backend:

```bash
cd server
npm run dev
```

Backend runs at:

```text
http://localhost:5000
```

Start the frontend in a second terminal:

```bash
cd client
npm run dev
```

Frontend runs at:

```text
http://localhost:5173
```

## How To Use

1. Open `http://localhost:5173`.
2. Select your NFL team.
3. Click `Start`.
4. When it is your turn, choose a player from the available players list.
5. The backend records your pick, then AI teams automatically pick until your next turn.
6. Continue until all 28 picks are complete.

## API Endpoints

```text
GET /health
```

Returns `OK`.

```text
GET /teams
```

Returns all selectable teams.

```text
POST /start-draft
```

Body:

```json
{
  "userTeamId": 1
}
```

Starts a new draft and returns the current draft state.

```text
POST /pick
```

Body:

```json
{
  "playerId": 1
}
```

Applies the user pick, runs AI picks until the next user turn or draft completion, and returns updated draft state.

```text
GET /state
```

Returns the current in-memory draft state.

## Draft Rules

- Same draft order every round
- No snake draft
- 7 teams
- 4 rounds
- 28 total selections
- Each team drafts 4 players
- Picked players are removed from the available pool
- Duplicate and invalid picks are rejected

## Build

Build the frontend:

```bash
cd client
npm run build
```

Start the production backend:

```bash
cd server
npm start
```

