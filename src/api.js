const API_URL = 'https://bxip1rz4rh.execute-api.us-east-2.amazonaws.com/medassist-api';

export async function sendMessages(messages) {
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages }),
  });
  return response.json();
}
