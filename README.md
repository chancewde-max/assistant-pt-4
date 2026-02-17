# Claude Personal Assistant v2

A web-based personal assistant with **real integrations**: Brave web search, PDF reading, SMTP email, and Google Calendar.

## What's New in v2

| Feature | How it works |
|---|---|
| 🔍 **Web Search** | Brave Search API — real live search results |
| 📄 **PDF Reader** | Upload PDFs, Claude reads & answers questions about them |
| 📧 **Send Email** | SMTP — works with Gmail, Outlook, Yahoo, any provider |
| 📅 **Google Calendar** | Create events directly from chat |

## Quick Start

### 1. Deploy to Vercel

```bash
git init && git add -A && git commit -m "v2"
# Push to GitHub, then import at vercel.com/new
```

### 2. Set Environment Variables

In Vercel dashboard → Settings → Environment Variables, add:

**Required:**
| Variable | Value |
|---|---|
| `ANTHROPIC_API_KEY` | Your Anthropic API key |

**For Web Search:**
| Variable | Value |
|---|---|
| `BRAVE_API_KEY` | Get free at [brave.com/search/api](https://brave.com/search/api/) |

**For Email:**
| Variable | Value |
|---|---|
| `SMTP_HOST` | `smtp.gmail.com` (or your provider) |
| `SMTP_PORT` | `587` |
| `SMTP_USER` | Your email address |
| `SMTP_PASS` | App password (NOT your regular password) |

> **Gmail users:** Enable 2-Step Verification, then create an App Password at [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords)

**For Google Calendar:**
| Variable | Value |
|---|---|
| `GOOGLE_CLIENT_ID` | From Google Cloud Console |
| `GOOGLE_CLIENT_SECRET` | From Google Cloud Console |
| `GOOGLE_REFRESH_TOKEN` | Generated via `/api/google-auth` |

### 3. Set Up Google Calendar (detailed)

1. Go to [console.cloud.google.com](https://console.cloud.google.com)
2. Create a new project
3. Enable **Google Calendar API** (APIs & Services → Library)
4. Create credentials → **OAuth 2.0 Client ID** (Web application)
5. Add `https://localhost/callback` as an authorized redirect URI
6. Copy the Client ID and Client Secret to Vercel env vars
7. Deploy your app
8. Visit `https://your-app.vercel.app/api/google-auth` — it will give you an auth URL
9. Authorize access, copy the code from the redirect URL
10. Visit `https://your-app.vercel.app/api/google-auth?code=YOUR_CODE`
11. Copy the `refresh_token` and add it as `GOOGLE_REFRESH_TOKEN` in Vercel

### 4. Redeploy

After adding env vars, go to Deployments → Redeploy.

## Usage Examples

**Web Search:**
> "What's the weather in Tokyo right now?"
> "Search for the best restaurants in Austin"

**PDF:**
> Click 📎 → Upload a PDF → "Summarize this document"
> "What are the key findings in section 3?"

**Email:**
> "Send an email to john@example.com about the project deadline"
> Claude will show you a preview and ask for confirmation before sending

**Calendar:**
> "Schedule a meeting with the team on Friday at 2pm"
> "Add a dentist appointment for March 20th at 10am"

## Project Structure

```
claude-assistant-web/
├── api/
│   ├── chat.js          # Main Claude endpoint with all tools
│   ├── upload.js         # PDF upload & text extraction
│   └── google-auth.js    # Google Calendar OAuth helper
├── src/
│   ├── components/
│   │   ├── ChatMessage.jsx   # Messages with tool badges
│   │   ├── ChatInput.jsx     # Input with file upload
│   │   ├── Sidebar.jsx       # Navigation & settings
│   │   └── ToolActivity.jsx  # Tool use indicator
│   ├── hooks/
│   │   └── useChat.js        # Chat + upload state
│   ├── services/
│   │   └── claude.js         # API client
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── .env.example
├── vercel.json
└── package.json
```

## Features Work Independently

Each integration is independent — if you only set up Brave Search, that will work even without email or calendar configured. Claude will tell the user if a tool isn't set up yet.

## Security Notes

- API keys are **server-side only** — never sent to the browser
- Email: Claude always asks for confirmation before sending
- Calendar: Uses OAuth with minimal scope (calendar.events only)
- Optional `AUTH_PASSWORD` to restrict access
- PDF text is processed server-side and never stored

## License

MIT
