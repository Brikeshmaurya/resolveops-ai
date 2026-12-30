# ResolveOps AI

AI on-call engineer for microservices. It detects a failure, investigates it,
suggests a fix and applies it only after a human approves.

## How it works
1. Monitor sends test requests and opens an incident on repeated failures.
2. AI agent reads incidents, logs and health through MCP tools.
3. RAG (pgvector) finds the closest runbook.
4. User logs in and approves or rejects the fix.
5. The fix is applied, verified with test orders, or escalated.

## Tech stack
Java 25, Spring Boot, Spring Security (JWT), PostgreSQL + pgvector,
Python, FastAPI, MCP, Groq LLM, sentence-transformers, React, Docker

## Run locally
Create `.env` in the root:

```
GROQ_API_KEY=
GROQ_MODEL=openai/gpt-oss-120b
ADMIN_USERNAME=
ADMIN_PASSWORD=
JWT_SECRET=   # at least 32 characters
AGENT_KEY=
```

1. `docker compose up -d`
2. Run PaymentApplication, OrderApplication and IncidentApplication.
3. In `ai/agent-service`:
   ```
   python -m venv .venv
   .venv\Scripts\python -m pip install groq python-dotenv "mcp<2" httpx fastapi uvicorn sentence-transformers "psycopg[binary]" pgvector
   .venv\Scripts\python rag.py
   .venv\Scripts\python -m uvicorn app:app --port 8000
   ```
4. In `frontend`: `npm install` then `npm run dev`
5. Open http://localhost:5173 and click **Break payment**.

## Limitations
- Demo services with injected faults only.
- The only automatic fix is resetting the injected fault.
- Fault and investigate endpoints are not protected yet.