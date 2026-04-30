import requests
import json

url = "http://127.0.0.1:8000/api/v1/ai/market-intelligence"

try:
    response = requests.get(url)
    print(f"Status: {response.status_code}")
    data = response.json()
    print(f"Generated at: {data.get('generated_at')}")
    print(f"Insights count: {len(data.get('insights', []))}")
    if data.get('insights') and "fallback" in data['insights'][0].get('source', '').lower():
        print("RECEIVED FALLBACK DATA")
    else:
        print("RECEIVED LIVE DATA")
    print(f"Source: {data.get('insights', [{}])[0].get('source')}")
    print(json.dumps(data, indent=2)[:500] + "...")
except Exception as e:
    print(f"Error: {e}")
