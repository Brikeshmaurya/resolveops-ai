import json
import httpx
from fastapi import FastAPI, HTTPException
from agent import investigate

app = FastAPI(title="ResolveOps Agent")
INCIDENTS = "http://localhost:8083/incidents"


@app.post("/investigate")
async def run_investigation():
    async with httpx.AsyncClient(timeout=10) as client:
        current = (await client.get(INCIDENTS)).json()
        if not any(i["status"] == "OPEN" for i in current):
            raise HTTPException(409, "No open incidents")

        result = await investigate()
        saved = await client.post(f"{INCIDENTS}/diagnosis", json={
            "diagnosis": json.dumps(result),
            "suggestedFix": result.get("suggested_fix", "escalate")})
        saved.raise_for_status()
        return result
