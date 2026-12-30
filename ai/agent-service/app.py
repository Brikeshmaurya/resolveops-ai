import asyncio
import json
from contextlib import asynccontextmanager
import os

import httpx
from fastapi import FastAPI, HTTPException

from agent import investigate

INCIDENTS = "http://localhost:8083/incidents"
lock = asyncio.Lock()


async def get_open() -> list:
    async with httpx.AsyncClient(timeout=10) as client:
        data = (await client.get(INCIDENTS)).json()
    return [i for i in data if i["status"] == "OPEN"]


async def diagnose() -> dict:
    async with lock:
        if not await get_open():
            raise HTTPException(409, "No open incidents")
        result = await investigate()
        async with httpx.AsyncClient(timeout=10) as client:
            saved = await client.post(f"{INCIDENTS}/diagnosis",headers={"X-Agent-Key": os.getenv("AGENT_KEY")}, json={
                "diagnosis": json.dumps(result),
                "suggestedFix": result.get("suggested_fix", "escalate")})
            saved.raise_for_status()
        return result


async def watch():
    while True:
        await asyncio.sleep(5)
        try:
            if any(not i["diagnosis"] for i in await get_open()):
                await asyncio.sleep(8)  # baaki related incidents ban jayein
                if any(not i["diagnosis"] for i in await get_open()):
                    print("Auto investigation started")
                    await diagnose()
        except Exception as e:
            print("Auto investigation failed:", e)
            await asyncio.sleep(60)  # baar-baar LLM call na ho


@asynccontextmanager
async def lifespan(app: FastAPI):
    task = asyncio.create_task(watch())
    yield
    task.cancel()


app = FastAPI(title="ResolveOps Agent", lifespan=lifespan)


@app.post("/investigate")
async def run_investigation():
    return await diagnose()