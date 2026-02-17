/**
 * Claude API Service v2
 * Calls /api/chat and /api/upload serverless endpoints.
 */

export async function sendMessage(messages, password) {
  const headers = { "Content-Type": "application/json" };
  if (password) headers["Authorization"] = `Bearer ${password}`;

  const res = await fetch("/api/chat", {
    method: "POST",
    headers,
    body: JSON.stringify({
      messages: messages.map((m) => ({
        role: m.role,
        content: m.content,
      })),
    }),
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
    throw new Error(data.error || `Server error: ${res.status}`);
  }

  const data = await res.json();
  return {
    text: data.response,
    toolsUsed: data.tools_used || [],
    usage: data.usage,
  };
}

export async function uploadPDF(file, password) {
  const formData = new FormData();
  formData.append("file", file);

  const headers = {};
  if (password) headers["Authorization"] = `Bearer ${password}`;

  const res = await fetch("/api/upload", {
    method: "POST",
    headers,
    body: formData,
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
    throw new Error(data.error || `Upload failed: ${res.status}`);
  }

  return await res.json();
}
