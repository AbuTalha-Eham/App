"use client";

import { useEffect, useRef, useState } from "react";
import { Sparkles, Send, User, Loader2, RefreshCw } from "lucide-react";
import { useStore } from "@/lib/store";
import { buildAssistantContext } from "@/lib/analytics";
import { DataReady } from "@/components/data-ready";
import { Markdown } from "@/components/assistant/markdown";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/logo";
import { cn } from "@/lib/utils";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  source?: "openai" | "heuristic";
}

const EXAMPLE_PROMPTS = [
  "Show me unpaid invoices",
  "Which leads haven't been contacted in 7 days?",
  "Summarize this month's revenue",
  "What's on the schedule this week?",
  "Create an estimate for a tree removal job",
];

export default function AssistantPage() {
  return (
    <DataReady>
      <AssistantContent />
    </DataReady>
  );
}

function AssistantContent() {
  const { db } = useStore();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  async function ask(question: string) {
    const q = question.trim();
    if (!q || loading) return;

    const userMsg: Message = { id: crypto.randomUUID(), role: "user", content: q };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/ai/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q, context: buildAssistantContext(db) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "Request failed");
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: data.answer as string,
          source: data.source,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content:
            "Sorry, I ran into a problem answering that. Please try again. " +
            (err instanceof Error ? `(${err.message})` : ""),
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  const hasMessages = messages.length > 0;

  return (
    <div className="mx-auto flex h-[calc(100dvh-7rem)] max-w-3xl flex-col">
      {/* Header */}
      <div className="flex items-center justify-between pb-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-500 text-white">
            <Sparkles className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-lg font-semibold text-foreground">AI Assistant</h1>
            <p className="text-xs text-muted-foreground">
              Ask anything about {db.settings.businessName}
            </p>
          </div>
        </div>
        {hasMessages ? (
          <Button variant="ghost" size="sm" onClick={() => setMessages([])}>
            <RefreshCw className="h-4 w-4" /> New chat
          </Button>
        ) : null}
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 space-y-5 overflow-y-auto rounded-xl border border-border bg-card/40 p-4">
        {!hasMessages ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <Logo showWordmark={false} className="scale-150" />
            <h2 className="mt-5 text-lg font-semibold text-foreground">
              How can I help you run your business?
            </h2>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              I can read your customers, estimates, invoices, and schedule to answer questions and
              draft work.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {EXAMPLE_PROMPTS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => ask(p)}
                  className="rounded-full border border-border bg-background px-3.5 py-1.5 text-sm text-foreground transition-colors hover:border-primary/40 hover:bg-accent"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m) => <ChatBubble key={m.id} message={m} />)
        )}
        {loading ? (
          <div className="flex items-center gap-3">
            <BubbleAvatar role="assistant" />
            <div className="flex items-center gap-2 rounded-2xl rounded-tl-sm bg-muted px-4 py-3 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Thinking…
            </div>
          </div>
        ) : null}
      </div>

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(input);
        }}
        className="mt-4 flex items-end gap-2"
      >
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              ask(input);
            }
          }}
          rows={1}
          placeholder="Ask a question…  (Shift+Enter for a new line)"
          className="max-h-40 min-h-[44px] flex-1 resize-none rounded-xl border border-input bg-background px-4 py-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        />
        <Button type="submit" size="icon" className="h-11 w-11 rounded-xl" disabled={!input.trim() || loading}>
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </div>
  );
}

function ChatBubble({ message }: { message: Message }) {
  const isUser = message.role === "user";
  return (
    <div className={cn("flex items-start gap-3", isUser && "flex-row-reverse")}>
      <BubbleAvatar role={message.role} />
      <div
        className={cn(
          "max-w-[85%] rounded-2xl px-4 py-3",
          isUser
            ? "rounded-tr-sm bg-primary text-primary-foreground"
            : "rounded-tl-sm bg-muted text-foreground",
        )}
      >
        {isUser ? (
          <p className="whitespace-pre-line text-sm">{message.content}</p>
        ) : (
          <Markdown content={message.content} />
        )}
      </div>
    </div>
  );
}

function BubbleAvatar({ role }: { role: "user" | "assistant" }) {
  return (
    <span
      className={cn(
        "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
        role === "user"
          ? "bg-secondary text-secondary-foreground"
          : "bg-gradient-to-br from-indigo-500 to-violet-500 text-white",
      )}
    >
      {role === "user" ? <User className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
    </span>
  );
}
