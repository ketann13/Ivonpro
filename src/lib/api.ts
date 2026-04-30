const API_URL = (import.meta.env.VITE_API_URL as string) || 'http://localhost:8000';

export async function callAI<T>(endpoint: string, body: object = {}, method: 'GET' | 'POST' = 'POST'): Promise<T> {
  const res = await fetch(`${API_URL}/api/v1/${endpoint}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: method === 'GET' ? undefined : JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.text().catch(() => 'Unknown error');
    throw new Error(`AI service error ${res.status}: ${err}`);
  }
  return res.json();
}
