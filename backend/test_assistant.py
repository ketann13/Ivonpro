import requests
import json

url = "http://127.0.0.1:8000/api/v1/ai/assistant"
payload = {
    "query": "Which products need restocking?",
    "inventory_summary": "Product A: 5 units, Reorder 10; Product B: 20 units, Reorder 10",
    "sales_summary": "Order 1: 500 INR",
    "gst_summary": "Total GST: 50 INR",
    "people_summary": "1 Supplier, 1 Customer"
}

try:
    response = requests.post(url, json=payload)
    print(f"Status: {response.status_code}")
    print(json.dumps(response.json(), indent=2))
except Exception as e:
    print(f"Error: {e}")
