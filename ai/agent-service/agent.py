import asyncio, json, os, sys
from pathlib import Path
from dotenv import load_dotenv, find_dotenv
from groq import Groq
from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client
from rag import search

load_dotenv(find_dotenv())
llm = Groq(max_retries=5)
MODEL = os.getenv("GROQ_MODEL")
SERVER = Path(__file__).resolve().parents[2] / "integrations" / "mcp-server" / "server.py"

SYSTEM = """You investigate incidents. order-service calls payment-service.
Call get_incidents only once. Then read the logs of each affected service.
Health may show UP even when requests fail. Stop when you have enough evidence."""


async def investigate() -> dict:
    params = StdioServerParameters(command=sys.executable, args=[str(SERVER)])
    async with stdio_client(params) as (read, write):
        async with ClientSession(read, write) as session:
            await session.initialize()
            tools = [{"type": "function", "function": {
                "name": t.name, "description": t.description, "parameters": t.inputSchema}}
                for t in (await session.list_tools()).tools]
            messages = [{"role": "system", "content": SYSTEM},
                        {"role": "user", "content": "Find the root cause of open incidents."}]
            evidence = []
            seen = set()

            for _ in range(6):
                msg = llm.chat.completions.create(
                    model=MODEL, messages=messages, tools=tools).choices[0].message
                if not msg.tool_calls:
                    break
                messages.append({"role": "assistant", "content": msg.content or "",
                                 "tool_calls": [c.model_dump() for c in msg.tool_calls]})
                for call in msg.tool_calls:
                    args = json.loads(call.function.arguments or "{}")
                    print("Tool:", call.function.name, args)
                    result = await session.call_tool(call.function.name, args)
                    text = "\n".join(c.text for c in result.content)[:2000]
                    evidence.append(f"{call.function.name} {args}:\n{text}")
                    seen.add((call.function.name, args.get("service")))
                    messages.append({"role": "tool", "tool_call_id": call.id, "content": text})

            for name in ("order-service", "payment-service"):
                if ("read_logs", name) not in seen:
                    print("Tool (auto): read_logs", name)
                    result = await session.call_tool("read_logs", {"service": name})
                    evidence.append(f"read_logs {name}:\n{result.content[0].text[:2000]}")

            logs = await session.call_tool("read_logs", {"service": "payment-service"})
            latest = [l.split(" : ", 1)[-1] for l in logs.content[0].text.splitlines()[-3:]]
            name, runbook = search("\n".join(latest))
            print("Runbook:", name)

            prompt = ("order-service calls payment-service. From this evidence, reply in JSON with keys "
                      "root_cause, affected_service, evidence, suggested_fix, risk. "
                      "suggested_fix must be exactly one of: reset_fault, escalate. "
                      "Follow the runbook if it matches the latest errors.\n\n"
                      f"Runbook {name}:\n{runbook}\n\n" + "\n\n".join(evidence))
            final = llm.chat.completions.create(
                model=MODEL, messages=[{"role": "user", "content": prompt}],
                response_format={"type": "json_object"})
            return json.loads(final.choices[0].message.content)


if __name__ == "__main__":
    print(json.dumps(asyncio.run(investigate()), indent=2))
