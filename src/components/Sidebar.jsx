import React, { useState } from "react";
import {
  MessageSquare,
  Plus,
  Settings,
  Search,
  Calendar,
  Mail,
  FileText,
  X,
  Lock,
  ExternalLink,
} from "lucide-react";

export default function Sidebar({ onClearChat, password, onPasswordChange, uploadedDocs }) {
  const [showSettings, setShowSettings] = useState(false);
  const [pwInput, setPwInput] = useState(password || "");

  const save = () => {
    onPasswordChange(pwInput.trim());
    setShowSettings(false);
  };

  return (
    <div className="w-64 bg-surface-900 border-r border-surface-800 flex flex-col h-full shrink-0">
      {/* Header */}
      <div className="p-4 border-b border-surface-800">
        <h1 className="text-base font-semibold text-surface-100 flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-accent-500 flex items-center justify-center">
            <MessageSquare size={14} className="text-white" />
          </div>
          Claude Assistant
        </h1>
        <p className="text-xs text-surface-300 mt-1 ml-9">v2.0</p>
      </div>

      {/* New Chat */}
      <div className="p-3">
        <button
          onClick={onClearChat}
          className="w-full flex items-center gap-2 px-3 py-2 text-sm text-surface-200 rounded-lg border border-surface-700 hover:bg-surface-800 transition-colors"
        >
          <Plus size={16} />
          New Chat
        </button>
      </div>

      {/* Capabilities */}
      <div className="px-3 flex-1 overflow-y-auto">
        <p className="text-xs font-medium text-surface-300 uppercase tracking-wider mb-2 px-3">
          Tools
        </p>
        <div className="space-y-0.5">
          {[
            { icon: MessageSquare, label: "Chat", color: "text-accent-400" },
            { icon: Search, label: "Web Search", color: "text-blue-400" },
            { icon: FileText, label: "PDF Reader", color: "text-red-400" },
            { icon: Mail, label: "Send Email", color: "text-green-400" },
            { icon: Calendar, label: "Calendar", color: "text-purple-400" },
          ].map(({ icon: Icon, label, color }) => (
            <div
              key={label}
              className="flex items-center gap-2 px-3 py-2 text-sm rounded-lg text-surface-100 bg-surface-800/50"
            >
              <Icon size={15} className={color} />
              {label}
              <span className="ml-auto w-1.5 h-1.5 rounded-full bg-emerald-400" />
            </div>
          ))}
        </div>

        {/* Uploaded docs */}
        {uploadedDocs && uploadedDocs.length > 0 && (
          <div className="mt-4">
            <p className="text-xs font-medium text-surface-300 uppercase tracking-wider mb-2 px-3">
              Documents
            </p>
            <div className="space-y-1">
              {uploadedDocs.map((doc, i) => (
                <div
                  key={i}
                  className="flex items-center gap-2 px-3 py-1.5 text-xs rounded-lg text-surface-200 bg-surface-800/30"
                >
                  <FileText size={12} className="text-red-400 shrink-0" />
                  <span className="truncate">{doc.filename}</span>
                  <span className="ml-auto text-surface-300 shrink-0">
                    {doc.pages}p
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Settings */}
      <div className="p-3 border-t border-surface-800">
        <button
          onClick={() => setShowSettings(!showSettings)}
          className="w-full flex items-center gap-2 px-3 py-2 text-sm text-surface-300 hover:text-surface-100 rounded-lg hover:bg-surface-800 transition-colors"
        >
          <Settings size={15} />
          Settings
        </button>
      </div>

      {/* Settings Modal */}
      {showSettings && (
        <div className="absolute inset-0 bg-surface-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface-900 border border-surface-700 rounded-2xl p-6 w-full max-w-lg shadow-2xl max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-surface-100 flex items-center gap-2">
                <Lock size={18} />
                Settings
              </h2>
              <button
                onClick={() => setShowSettings(false)}
                className="text-surface-300 hover:text-surface-100"
              >
                <X size={20} />
              </button>
            </div>

            {/* Password */}
            <label className="block text-sm text-surface-200 mb-1.5">
              Access Password
            </label>
            <input
              type="password"
              value={pwInput}
              onChange={(e) => setPwInput(e.target.value)}
              placeholder="Leave empty if not set"
              className="w-full bg-surface-800 border border-surface-700 rounded-lg px-3 py-2 text-sm text-surface-100 placeholder:text-surface-300 outline-none focus:border-accent-500/50 mb-4"
            />

            {/* Integration status */}
            <p className="text-sm font-medium text-surface-200 mb-2">
              Integration Status
            </p>
            <p className="text-xs text-surface-300 mb-3">
              Set these as environment variables in your Vercel dashboard.
            </p>

            <div className="space-y-2 mb-4">
              {[
                { name: "Anthropic API", envVar: "ANTHROPIC_API_KEY", required: true },
                { name: "Brave Search", envVar: "BRAVE_API_KEY", url: "https://brave.com/search/api/" },
                { name: "SMTP Email", envVar: "SMTP_HOST + SMTP_USER + SMTP_PASS" },
                { name: "Google Calendar", envVar: "GOOGLE_CLIENT_ID + GOOGLE_REFRESH_TOKEN" },
              ].map(({ name, envVar, url }) => (
                <div
                  key={name}
                  className="flex items-center gap-2 px-3 py-2 bg-surface-800/50 rounded-lg text-xs"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-surface-300" />
                  <span className="text-surface-200 font-medium">{name}</span>
                  <span className="text-surface-300 truncate">— {envVar}</span>
                  {url && (
                    <a
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className="ml-auto text-accent-400 hover:text-accent-300"
                    >
                      <ExternalLink size={12} />
                    </a>
                  )}
                </div>
              ))}
            </div>

            <button
              onClick={save}
              className="w-full bg-accent-600 hover:bg-accent-500 text-white text-sm font-medium py-2 rounded-lg transition-colors"
            >
              Save
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
