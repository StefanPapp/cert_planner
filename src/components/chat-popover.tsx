"use client";

import { useChat } from "@ai-sdk/react";
import { useState, useRef, useEffect } from "react";

const PENDING_LABELS: Record<string, string> = {
  "tool-search_certifications": "Searching the catalogue…",
  "tool-get_certification": "Reading the certification…",
  "tool-web_search": "Searching the web…",
};

function isPending(part: { type: string }): boolean {
  const { state } = part as { state?: string };
  return state === "input-streaming" || state === "input-available";
}

export function ChatPopover() {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const { messages, sendMessage, status, error } = useChat();
  const isBusy = status === "submitted" || status === "streaming";

  // Auto-scroll on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Auto-focus input when popover opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  const handleSend = () => {
    const text = input.trim();
    if (!text || isBusy) return;
    sendMessage({ text });
    setInput("");
  };

  return (
    <>
      {/* Chat button, anchored to the map so it never covers a side panel */}
      <button
        onClick={() => setIsOpen((o) => !o)}
        className="absolute bottom-5 right-5 z-30 w-12 h-12 rounded-full bg-[#252838] border border-[#3b82f6] text-[#3b82f6] flex items-center justify-center hover:bg-[#3b82f6] hover:text-white transition-colors shadow-lg"
        title="Open the certification assistant"
        aria-label="Open the certification assistant"
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      </button>

      {/* Chat popover */}
      {isOpen && (
        <div className="absolute bottom-20 right-5 z-30 w-[400px] max-w-[calc(100%-2.5rem)] h-[500px] max-h-[calc(100%-7rem)] bg-[#161822] border border-[#252838] rounded-xl shadow-2xl flex flex-col overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-[#252838] shrink-0">
            <h3 className="text-sm font-semibold text-white">
              Certification assistant
            </h3>
            <button
              onClick={() => setIsOpen(false)}
              aria-label="Close chat"
              className="text-[#666] hover:text-white text-lg leading-none"
            >
              x
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.length === 0 && (
              <p className="text-sm text-[#555] text-center mt-8">
                Ask which certifications fit a role, how two of them compare,
                what to take first, or where to find training material. I can
                read the catalogue but cannot change it or your plan.
              </p>
            )}
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${
                  msg.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-lg px-3 py-2 text-sm leading-relaxed ${
                    msg.role === "user"
                      ? "bg-[#3b82f6]/20 text-[#ccc]"
                      : "bg-[#1e2235] text-[#ccc]"
                  }`}
                >
                  {msg.parts.map((part, i) => {
                    if (part.type === "text") {
                      return (
                        <span key={i} className="whitespace-pre-wrap">
                          {part.text}
                        </span>
                      );
                    }
                    if (!part.type.startsWith("tool-")) return null;
                    if (isPending(part)) {
                      const label = PENDING_LABELS[part.type];
                      return label ? (
                        <div key={i} className="mt-2 text-xs text-[#888]">
                          {label}
                        </div>
                      ) : null;
                    }
                    return null;
                  })}
                </div>
              </div>
            ))}
            {isBusy && (
              <p className="text-xs text-[#666]">Thinking…</p>
            )}
            {error && (
              <div className="px-3 py-2 rounded-lg text-xs bg-[#ef4444]/15 text-[#ef4444] border border-[#ef4444]/30">
                The assistant failed to respond. Check the AI provider API key
                and try again.
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-3 border-t border-[#252838] shrink-0">
            <div className="flex gap-2">
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder="Ask about certifications…"
                aria-label="Message"
                className="flex-1 bg-[#1e2235] border border-[#252838] rounded-lg px-3 py-2 text-sm text-[#ccc] placeholder-[#555] focus:outline-none focus:border-[#3b82f6]"
              />
              <button
                onClick={handleSend}
                disabled={isBusy || !input.trim()}
                className="px-3 py-2 bg-[#3b82f6] text-white rounded-lg text-sm hover:bg-[#2563eb] transition-colors shrink-0 disabled:opacity-40"
              >
                Send
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
