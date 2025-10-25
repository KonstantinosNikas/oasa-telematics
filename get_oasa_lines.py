import requests
import json
import time

INPUT_FILE = "oasa_lines.json"  # your existing JSON with LineCode + LineID
OUTPUT_FILE = "oasa_lines_with_routecodes.json"

with open(INPUT_FILE, "r", encoding="utf-8") as f:
    lines = json.load(f)

BASE_URL = "http://telematics.oasa.gr/api/"
HEADERS = {
    "User-Agent": "Mozilla/5.0",
    "Accept": "application/json, text/javascript, */*; q=0.01",
    "X-Requested-With": "XMLHttpRequest",
    "Referer": "http://telematics.oasa.gr/"
}

for i, line in enumerate(lines, start=1):
    line_code = line.get("LineCode")
    if not line_code:
        continue

    print(f"[{i}/{len(lines)}] Fetching route codes for LineCode={line_code}...")

    try:
        params = {"act": "getRoutesForLine", "p1": line_code}
        response = requests.get(BASE_URL, params=params, headers=HEADERS, timeout=10)
        response.raise_for_status()
        data = response.json()

        # extract only "route_code"
        route_codes = [
            item.get("route_code")
            for item in data
            if isinstance(item, dict) and item.get("route_code")
        ]

        # attach to line entry
        line["RouteCodes"] = route_codes
        print(f"  → Found {len(route_codes)} route codes")

    except Exception as e:
        print(f"  ⚠️ Error fetching routes for LineCode={line_code}: {e}")
        line["RouteCodes"] = []

    # be polite to the server
    time.sleep(0.3)

with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
    json.dump(lines, f, indent=2, ensure_ascii=False)

print(f"\n✅ Done! Saved enriched JSON to '{OUTPUT_FILE}'")
