import React, { useState, useEffect, useRef } from "react";
import Sidebar from "./components/Sidebar";
import ChatMessage from "./components/ChatMessage";
import ChatInput from "./components/ChatInput";
import { useChat } from "./hooks/useChat";
import { Bot, Search, FileText, Mail, Calendar } from "lucide-react";

function WelcomeScreen() {
  return (
    <div className="flex-1 flex items-center justify-center p-8">
      <div className="text-center max-w-lg">
        <div className="w-16 h-16 rounded-2xl bg-accent-500/20 flex items-center justify-center mx-auto mb-6">
          <Bot size={32} className="text-accent-400" />
        </div>
        <h2 className="text-2xl font-semibold text-surface-100 mb-3">
          Your Personal Assistant
        </h2>
        <p className="text-surface-300 mb-8 leading-relaxed">
          Powered by Claude with real tools. Search the web, read PDFs,
          send emails, and manage your calendar.
        </p>
        <div className="grid grid-cols-2 gap-3 text-left">
          {[
            {
              icon: Search,
              title: "Web Search",
              desc: "Brave Search — live results",
              color: "text-blue-400",
              example: '"What\'s the latest news on AI?"',
            },
            {
              icon: FileText,
              title: "PDF Reader",
              desc: "Upload & analyze documents",
              color: "text-red-400",
              example: "Upload a PDF with 📎",
            },
            {
              icon: Mail,
              title: "Send Email",
              desc: "Compose & send via SMTP",
              color: "text-green-400",
              example: '"Email John about the meeting"',
            },
            {
              icon: Calendar,
              title: "Calendar",
              desc: "Create Google Calendar events",
              color: "text-purple-400",
              example: '"Schedule lunch Friday at noon"',
            },
          ].map(({ icon: Icon, title, desc, color, example }) => (
            <div
              key={title}
              className="flex flex-col gap-2 p-3 rounded-xl bg-surface-900/60 border border-surface-800"
            >
              <div className="flex items-center gap-2">
                <Icon size={18} className={color} />
                <p className="text-sm font-medium text-surface-100">{title}</p>
              </div>
              <p className="text-xs text-surface-300">{desc}</p>
              <p className="text-xs text-surface-300/60 italic">{example}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [password, setPassword] = useState(() => {
    try {
      return localStorage.getItem("claude_password") || "";
    } catch {
      return "";
    }
  });

  const { messages, isLoading, error, uploadedDocs, send, clearChat } =
    useChat(password);
  const scrollRef = useRef(null);

  useEffect(() => {
    try {
      if (password) localStorage.setItem("claude_password", password);
      else localStorage.removeItem("claude_password");
    } catch {}
  }, [password]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  return (
    <div className="flex h-screen bg-surface-950 relative">
      <Sidebar
        onClearChat={clearChat}
        password={password}
        onPasswordChange={setPassword}
        uploadedDocs={uploadedDocs}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {messages.length === 0 ? (
          <WelcomeScreen />
        ) : (
          <div ref={scrollRef} className="flex-1 overflow-y-auto">
            <div className="max-w-3xl mx-auto">
              {messages.map((msg, i) => (
                <ChatMessage key={i} message={msg} />
              ))}

              {isLoading && (
                <div className="flex items-center gap-2 px-4 py-4">
                  <div className="flex gap-1">
                    <span className="w-2 h-2 bg-accent-400 rounded-full animate-bounce" />
                    <span
                      className="w-2 h-2 bg-accent-400 rounded-full animate-bounce"
                      style={{ animationDelay: "0.1s" }}
                    />
                    <span
                      className="w-2 h-2 bg-accent-400 rounded-full animate-bounce"
                      style={{ animationDelay: "0.2s" }}
                    />
                  </div>
                  <span className="text-xs text-surface-300">
                    Claude is working...
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {error && (
          <div className="mx-4 mb-2 px-4 py-2 bg-red-500/10 border border-red-500/30 rounded-lg text-sm text-red-400">
            {error}
          </div>
        )}

        <ChatInput onSend={send} isLoading={isLoading} />
      </div>
    </div>
  );
}
