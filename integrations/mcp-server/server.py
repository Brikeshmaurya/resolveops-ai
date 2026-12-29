from pathlib import Path
import httpx
from mcp.server.fastmcp import FastMCP

mcp = FastMCP("resolveops-tools")
LOGS = Path(__file__).resolve().parents[2] / "logs"
SERVICES = {
    "order-service": (8081, "order.log"),
    "payment-service": (8082, "payment.log"),
}

@mcp.tool()
def get_incidents() -> list:
    """Return all currently open incidents."""
    data = httpx.get("http://localhost:8083/incidents", timeout=5).json()
    return [i for i in data if i["status"] == "OPEN"]

@mcp.tool()
def check_health(service: str) -> str:
    """Check health of order-service or payment-service."""
    if service not in SERVICES:
        return "Unknown service"
    port = SERVICES[service][0]
    try:
        return httpx.get(f"http://localhost:{port}/actuator/health", timeout=5).text
    except httpx.HTTPError as e:
        return f"Unreachable: {e}"

@mcp.tool()
def read_logs(service: str) -> str:
    """Return the latest WARN and ERROR log lines of a service."""
    if service not in SERVICES:
        return "Unknown service"
    path = LOGS / SERVICES[service][1]
    if not path.exists():
        return "Log file not found"
    lines = path.read_text(encoding="utf-8", errors="replace").splitlines()
    bad = [l[:200] for l in lines if " WARN " in l or " ERROR " in l]
    return "\n".join(bad[-15:]) or "No warnings or errors"

if __name__ == "__main__":
    mcp.run()