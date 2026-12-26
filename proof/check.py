"""Check the four files served by the Admiral VM and its HTTP health endpoint."""
import hashlib
import json
from pathlib import Path
from urllib.request import build_opener, ProxyHandler

base = "http://127.0.0.1:18462/"
root = Path(__file__).resolve().parent.parent
client = build_opener(ProxyHandler({}))
with client.open(base + "health", timeout=5) as response:
    data = json.load(response)
    if response.status != 200 or data.get("ready") is not True:
        raise RuntimeError("Guest not ready")
    print("GET /health", response.status, json.dumps(data))
for page in ("index.html", "art.js", "app.js", "style.css"):
    with client.open(base + page, timeout=5) as response:
        content = response.read()
    if content != (root / page).read_bytes():
        raise ValueError("Guest differs from source: " + page)
    print(hashlib.sha256(content).hexdigest(), page)
print("All four served assets match the repository.")
