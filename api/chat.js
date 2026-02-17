/**
 * Vercel Serverless Function: /api/chat
 *
 * Claude assistant with tools:
 *  - Brave Web Search
 *  - Google Calendar (create events)
 *  - Send Email (SMTP via Nodemailer)
 *  - PDF reading (handled via /api/upload, text injected into messages)
 *  - Notes
 *
 * Environment variables required:
 *  ANTHROPIC_API_KEY    — Anthropic API key
 *  BRAVE_API_KEY        — Brave Search API key
 *  SMTP_HOST            — SMTP server (e.g. smtp.gmail.com)
 *  SMTP_PORT            — SMTP port (587 for TLS)
 *  SMTP_USER            — Email address to send from
 *  SMTP_PASS            — Email password or app password
 *  GOOGLE_CLIENT_ID     — Google OAuth client ID (for Calendar)
 *  GOOGLE_CLIENT_SECRET — Google OAuth client secret
 *  GOOGLE_REFRESH_TOKEN — Google OAuth refresh token
 *
 * Optional:
 *  AUTH_PASSWORD         — Password-protect the app
 */

import nodemailer from "nodemailer";
import { google } from "googleapis";

const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";

const SYSTEM_PROMPT = `You are a powerful personal assistant web app. You have access to the following tools:

1. **Web Search** — Search the internet using Brave Search for current information, news, facts, etc.
2. **Send Email** — Send emails on the user's behalf. Always confirm the recipient, subject, and body with the user before sending.
3. **Google Calendar** — Create events on the user's Google Calendar. Ask for the event title, date, time, and duration.
4. **Notes** — Save and organize notes.

Guidelines:
- Use tools proactively when they help answer the user's question.
- For emails: ALWAYS confirm details with the user before calling send_email. Show them a preview first.
- For calendar: Confirm the event details before creating.
- When the user uploads a PDF, its text content will be provided. You can answer questions about it, summarize it, etc.
- Be concise but thorough. Format responses in markdown when appropriate.
- If a tool fails, explain the error clearly and suggest alternatives.`;

const TOOLS = [
  {
    name: "web_search",
    description:
      "Search the web using Brave Search for current information, news, weather, facts, documentation, etc. Returns titles, snippets, and URLs.",
    input_schema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "The search query. Be specific for better results.",
        },
        count: {
          type: "number",
          description: "Number of results to return (1-10, default 5)",
        },
      },
      required: ["query"],
    },
  },
  {
    name: "send_email",
    description:
      "Send an email via SMTP. Use this ONLY after the user has confirmed the recipient, subject, and body. Never send an email without explicit user confirmation.",
    input_schema: {
      type: "object",
      properties: {
        to: {
          type: "string",
          description: "Recipient email address",
        },
        subject: {
          type: "string",
          description: "Email subject line",
        },
        body: {
          type: "string",
          description:
            "Email body. Can include plain text. For rich formatting, use HTML tags.",
        },
        cc: {
          type: "string",
          description: "CC email addresses (comma-separated, optional)",
        },
      },
      required: ["to", "subject", "body"],
    },
  },
  {
    name: "create_calendar_event",
    description:
      "Create an event on the user's Google Calendar. Confirm event details with the user before calling this tool.",
    input_schema: {
      type: "object",
      properties: {
        summary: {
          type: "string",
          description: "Event title",
        },
        description: {
          type: "string",
          description: "Event description (optional)",
        },
        start_datetime: {
          type: "string",
          description:
            "Start date and time in ISO 8601 format (e.g. 2026-03-15T09:00:00-05:00). Include timezone offset.",
        },
        end_datetime: {
          type: "string",
          description:
            "End date and time in ISO 8601 format. If not specified, defaults to 1 hour after start.",
        },
        location: {
          type: "string",
          description: "Event location (optional)",
        },
      },
      required: ["summary", "start_datetime"],
    },
  },
  {
    name: "save_note",
    description: "Save a note with a title and content for later reference.",
    input_schema: {
      type: "object",
      properties: {
        title: { type: "string", description: "Note title" },
        content: { type: "string", description: "Note content" },
      },
      required: ["title", "content"],
    },
  },
];

// ─── Tool Implementations ────────────────────────────────────────────

async function braveSearch(query, count = 5) {
  const apiKey = process.env.BRAVE_API_KEY;
  if (!apiKey) {
    return JSON.stringify({
      error: "BRAVE_API_KEY not configured. Add it to your Vercel environment variables.",
      setup_url: "https://brave.com/search/api/",
    });
  }

  try {
    const params = new URLSearchParams({
      q: query,
      count: Math.min(count, 10).toString(),
    });

    const res = await fetch(
      `https://api.search.brave.com/res/v1/web/search?${params}`,
      {
        headers: {
          Accept: "application/json",
          "Accept-Encoding": "gzip",
          "X-Subscription-Token": apiKey,
        },
      }
    );

    if (!res.ok) {
      const text = await res.text();
      return JSON.stringify({ error: `Brave Search error ${res.status}: ${text}` });
    }

    const data = await res.json();
    const results = (data.web?.results || []).map((r) => ({
      title: r.title,
      url: r.url,
      snippet: r.description,
    }));

    return JSON.stringify({
      query,
      results,
      total: results.length,
    });
  } catch (err) {
    return JSON.stringify({ error: `Search failed: ${err.message}` });
  }
}

async function sendEmail(to, subject, body, cc) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;

  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    return JSON.stringify({
      error:
        "SMTP not configured. Add SMTP_HOST, SMTP_PORT, SMTP_USER, and SMTP_PASS to your Vercel environment variables.",
      setup_help: {
        gmail: "Use smtp.gmail.com, port 587, and generate an App Password at myaccount.google.com > Security > App Passwords",
        outlook: "Use smtp-mail.outlook.com, port 587",
        yahoo: "Use smtp.mail.yahoo.com, port 587",
      },
    });
  }

  try {
    const transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port: parseInt(SMTP_PORT || "587"),
      secure: parseInt(SMTP_PORT || "587") === 465,
      auth: {
        user: SMTP_USER,
        pass: SMTP_PASS,
      },
    });

    const mailOptions = {
      from: SMTP_USER,
      to,
      subject,
      html: body,
    };
    if (cc) mailOptions.cc = cc;

    const info = await transporter.sendMail(mailOptions);

    return JSON.stringify({
      success: true,
      message_id: info.messageId,
      to,
      subject,
      note: "Email sent successfully!",
    });
  } catch (err) {
    return JSON.stringify({ error: `Failed to send email: ${err.message}` });
  }
}

async function createCalendarEvent(summary, startDatetime, endDatetime, description, location) {
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN } = process.env;

  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_REFRESH_TOKEN) {
    return JSON.stringify({
      error:
        "Google Calendar not configured. Add GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_REFRESH_TOKEN to your Vercel environment variables.",
      setup_guide:
        "1. Create a project at console.cloud.google.com\n2. Enable Google Calendar API\n3. Create OAuth 2.0 credentials\n4. Use the /api/google-auth endpoint to get a refresh token",
    });
  }

  try {
    const oauth2Client = new google.auth.OAuth2(
      GOOGLE_CLIENT_ID,
      GOOGLE_CLIENT_SECRET
    );

    oauth2Client.setCredentials({
      refresh_token: GOOGLE_REFRESH_TOKEN,
    });

    const calendar = google.calendar({ version: "v3", auth: oauth2Client });

    // Default end time: 1 hour after start
    if (!endDatetime) {
      const start = new Date(startDatetime);
      start.setHours(start.getHours() + 1);
      endDatetime = start.toISOString();
    }

    const event = {
      summary,
      description: description || "",
      location: location || "",
      start: {
        dateTime: startDatetime,
      },
      end: {
        dateTime: endDatetime,
      },
    };

    const result = await calendar.events.insert({
      calendarId: "primary",
      resource: event,
    });

    return JSON.stringify({
      success: true,
      event_id: result.data.id,
      summary: result.data.summary,
      start: result.data.start.dateTime,
      end: result.data.end.dateTime,
      link: result.data.htmlLink,
      note: "Event created successfully!",
    });
  } catch (err) {
    return JSON.stringify({ error: `Calendar error: ${err.message}` });
  }
}

function saveNote(title, content) {
  // In production, store in a database (Vercel KV, Supabase, etc.)
  return JSON.stringify({
    success: true,
    note: { title, saved_at: new Date().toISOString() },
    note_text: "Note saved. (Integrate a database for persistence.)",
  });
}

// ─── Tool Router ─────────────────────────────────────────────────────

async function executeTool(name, input) {
  switch (name) {
    case "web_search":
      return await braveSearch(input.query, input.count);

    case "send_email":
      return await sendEmail(input.to, input.subject, input.body, input.cc);

    case "create_calendar_event":
      return await createCalendarEvent(
        input.summary,
        input.start_datetime,
        input.end_datetime,
        input.description,
        input.location
      );

    case "save_note":
      return saveNote(input.title, input.content);

    default:
      return JSON.stringify({ error: `Unknown tool: ${name}` });
  }
}

// ─── Claude API Call ─────────────────────────────────────────────────

async function callClaude(apiKey, messages) {
  const res = await fetch(ANTHROPIC_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 4096,
      system: SYSTEM_PROMPT,
      tools: TOOLS,
      messages,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Anthropic API error ${res.status}: ${text}`);
  }

  return res.json();
}

// ─── Main Handler ────────────────────────────────────────────────────

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST")
    return res.status(405).json({ error: "Method not allowed" });

  // Optional password protection
  const authPassword = process.env.AUTH_PASSWORD;
  if (authPassword) {
    const provided = req.headers.authorization?.replace("Bearer ", "");
    if (provided !== authPassword) {
      return res.status(401).json({ error: "Invalid password" });
    }
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "ANTHROPIC_API_KEY not configured" });
  }

  try {
    const { messages } = req.body;
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "messages array is required" });
    }

    let fullMessages = [...messages];
    let response = await callClaude(apiKey, fullMessages);
    const toolsUsed = [];

    // Tool use loop (max 10 iterations to prevent runaway)
    let iterations = 0;
    while (response.stop_reason === "tool_use" && iterations < 10) {
      iterations++;
      const assistantContent = response.content;
      fullMessages.push({ role: "assistant", content: assistantContent });

      const toolResults = [];
      for (const block of assistantContent) {
        if (block.type === "tool_use") {
          toolsUsed.push({ name: block.name, input: block.input });
          const result = await executeTool(block.name, block.input);
          toolResults.push({
            type: "tool_result",
            tool_use_id: block.id,
            content: result,
          });
        }
      }

      fullMessages.push({ role: "user", content: toolResults });
      response = await callClaude(apiKey, fullMessages);
    }

    // Extract final text
    const text = response.content
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("\n");

    return res.status(200).json({
      response: text,
      tools_used: toolsUsed,
      model: response.model,
      usage: response.usage,
    });
  } catch (err) {
    console.error("Chat API error:", err);
    return res.status(500).json({ error: err.message });
  }
}
