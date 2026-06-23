"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  Sparkles,
  Send,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Wrench,
  User,
  ChevronUp,
} from "lucide-react";
import type { GrapesEditorInstance } from "./grapes-editor";
import { toast } from "sonner";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editor: GrapesEditorInstance | null;
};

type Message = {
  role: "user" | "model" | "system";
  content: string;
  toolCall?: {
    name: string;
    html?: string;
    status: "pending" | "applied" | "failed";
  };
};

export function AiChatSheet({ open, onOpenChange, editor }: Props) {
  const [model, setModel] = useState<"gemini-lite" | "gemma">("gemini-lite");
  const [showModelMenu, setShowModelMenu] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "model",
      content:
        "Halo! Saya asisten AI desainer web Anda. Saya dapat membantu membuat section baru atau memodifikasi komponen halaman ini. Mau buat apa hari ini?",
    },
  ]);

  const chatEndRef = useRef<HTMLDivElement>(null);

  // Auto scroll to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async (customPrompt?: string) => {
    const promptToSend = (customPrompt || input).trim();
    if (!promptToSend) return;

    if (!customPrompt) {
      setInput("");
    }

    // Add user message
    const newMessages = [...messages, { role: "user" as const, content: promptToSend }];
    setMessages(newMessages);
    setLoading(true);

    // Get current context from GrapesJS editor
    let selectedHtml = "";
    let canvasHtml = "";

    if (editor) {
      canvasHtml = editor.getHtml() || "";
      const selected = editor.getSelected();
      if (selected) {
        const hasToHtml = (selected as unknown as { toHTML?: unknown }).toHTML;
        if (typeof hasToHtml === "function") {
          selectedHtml = (selected as unknown as { toHTML: () => string }).toHTML();
        } else if (typeof editor.getHtml === "function") {
          selectedHtml = editor.getHtml({ target: selected });
        }
      }
    }

    try {
      const response = await fetch("/api/builder/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: newMessages,
          selectedHtml,
          canvasHtml,
          model,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Gagal menghubungi asisten AI.");
      }

      const data = await response.json() as {
        text: string;
        toolCall?: { name: string; args: { html?: string } };
      };

      const assistantMessage: Message = {
        role: "model",
        content: data.text || "Proses selesai.",
      };

      let html = "";
      let toolName = "";

      if (data.toolCall) {
        toolName = data.toolCall.name;
        html = data.toolCall.args.html || "";
      } else {
        // Fallback: search for ```html ... ``` in data.text
        const codeBlockRegex = /```html\s*([\s\S]*?)\s*```/i;
        const match = data.text?.match(codeBlockRegex);
        if (match && match[1]) {
          html = match[1].trim();
          toolName = "replace_all_canvas";
          // Clean up message text so it doesn't repeat the code block
          assistantMessage.content = data.text.replace(codeBlockRegex, "").trim() || "Saya telah memperbarui halaman:";
        } else if (data.text?.trim().startsWith("<") && (data.text.includes("<section") || data.text.includes("<div"))) {
          // If the whole response is raw HTML
          html = data.text.trim();
          toolName = "replace_all_canvas";
          assistantMessage.content = "Saya telah memperbarui halaman:";
        }
      }

      if (html) {
        assistantMessage.toolCall = {
          name: toolName,
          html: html,
          status: "pending",
        };

        if (editor) {
          try {
            editor.setComponents(html);
            assistantMessage.toolCall.status = "applied";
            toast.success("Halaman berhasil diperbarui!");
          } catch (err) {
            console.error("GrapesJS Tool Call Error: ", err);
            assistantMessage.toolCall.status = "failed";
            toast.error("Gagal menerapkan perubahan ke editor.");
          }
        } else {
          assistantMessage.toolCall.status = "failed";
          toast.error("Editor tidak siap.");
        }
      }

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Terjadi kesalahan.";
      toast.error(msg);
      setMessages((prev) => [
        ...prev,
        {
          role: "model",
          content: `Maaf, saya mengalami error: ${msg}. Silakan coba lagi.`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const suggestions = [
    {
      label: "Create Hero Section",
      prompt: "buat hero section bertema dark mode dengan tombol violet",
    },
    {
      label: "Create Pricing Table",
      prompt: "buat tabel harga 3 kolom dengan detail fitur dan tombol CTA",
    },
    {
      label: "Create Contact Form",
      prompt: "buat section formulir kontak modern dengan layout dua kolom",
    },
  ];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-md h-full flex flex-col p-0 border-l border-border bg-popover"
      >
        <SheetHeader className="p-4 border-b border-border flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <div className="bg-primary/5 p-1.5 rounded-lg text-foreground/80 border border-border">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <SheetTitle className="text-foreground font-semibold text-sm">
                AI Assistant
              </SheetTitle>
              <SheetDescription className="text-[11px] text-muted-foreground">
                Chat & build your website with AI tools.
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        {/* Chat Thread */}
        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
          {messages.map((msg, idx) => {
            const isUser = msg.role === "user";
            return (
              <div
                key={idx}
                className={cn(
                  "flex flex-col gap-1 max-w-[85%] animate-in fade-in-50 duration-150",
                  isUser ? "self-end items-end" : "self-start items-start"
                )}
              >
                <div className="flex items-center gap-1 text-[9px] text-muted-foreground px-1">
                  {isUser ? (
                    <>
                      <span>You</span>
                      <User className="h-2.5 w-2.5" />
                    </>
                  ) : (
                    <>
                      <Sparkles className={cn(
                        "h-2.5 w-2.5",
                        model === "gemini-lite" ? "text-emerald-500" : "text-amber-500"
                      )} />
                      <span>
                        {model === "gemini-lite"
                          ? "Gemini 3.1 Flash Lite"
                          : "Gemma 4"}
                      </span>
                    </>
                  )}
                </div>
                <div
                  className={cn(
                    "rounded-xl px-3.5 py-2 text-xs leading-relaxed border shadow-xs",
                    isUser
                      ? "bg-foreground text-background border-foreground rounded-tr-none"
                      : "bg-muted/40 text-foreground border-border rounded-tl-none"
                  )}
                >
                  {msg.content}
                </div>

                {/* Tool Call Status Card */}
                {msg.toolCall && (
                  <div className="w-full bg-muted/20 border border-border rounded-lg p-2.5 mt-1 text-[11px] flex items-center justify-between shadow-xs animate-in zoom-in-95">
                    <div className="flex items-center gap-2 font-medium text-foreground">
                      <Wrench className="h-3.5 w-3.5 text-muted-foreground" />
                      <span>
                        {msg.toolCall.name === "replace_all_canvas"
                          ? "Page layout updated"
                          : "Canvas updated"}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      {msg.toolCall.status === "applied" ? (
                        <span className="flex items-center gap-1 text-emerald-500 font-semibold">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Applied
                        </span>
                      ) : msg.toolCall.status === "pending" ? (
                        <span className="flex items-center gap-1 text-amber-500 font-semibold">
                          <Loader2 className="h-3 w-3 animate-spin" />
                          Applying...
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-destructive font-semibold">
                          <AlertCircle className="h-3.5 w-3.5" />
                          Failed
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {/* Chat Suggestions when starting */}
          {messages.length === 1 && !loading && (
            <div className="mt-4 flex flex-col gap-2">
              <p className="text-[11px] text-muted-foreground px-1 font-medium">Suggestions:</p>
              {suggestions.map((s, i) => (
                <button
                  key={i}
                  onClick={() => handleSend(s.prompt)}
                  className="w-full text-left px-3 py-2.5 rounded-lg border border-border bg-background text-xs text-muted-foreground hover:bg-muted hover:text-foreground transition-all duration-150 shadow-xs flex items-center justify-between"
                >
                  <span>{s.label}</span>
                  <Sparkles className="h-3 w-3 text-muted-foreground/50" />
                </button>
              ))}
            </div>
          )}

          {/* Loading/typing indicator */}
          {loading && (
            <div className="self-start flex items-center gap-2 text-xs text-muted-foreground p-2 pl-4">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>AI is thinking...</span>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* Input Bar */}
        <div className="border-t border-border p-4 bg-background flex flex-col gap-2 relative">
          <div className="flex items-center justify-between">
            {editor?.getSelected() ? (
              <div className="flex items-center gap-1 bg-sky-500/10 text-sky-600 dark:text-sky-400 px-2 py-0.5 rounded-md text-[10px] font-medium border border-sky-500/20">
                <Wrench className="h-3 w-3" />
                <span>Selection Active</span>
              </div>
            ) : (
              <div />
            )}

            {/* Capsule Model Selector */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowModelMenu(!showModelMenu)}
                disabled={loading}
                className="inline-flex items-center gap-1 rounded-md border border-border bg-muted/40 px-2.5 py-0.5 text-[10px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-all duration-150 disabled:opacity-50"
              >
                {model === "gemini-lite" && (
                  <>
                    <Sparkles className="h-2.5 w-2.5 text-emerald-500" />
                    <span>Gemini 3.1 Flash Lite</span>
                  </>
                )}
                {model === "gemma" && (
                  <>
                    <span>🦙</span>
                    <span>Gemma 4</span>
                  </>
                )}
                <ChevronUp className="h-2.5 w-2.5 ml-0.5 text-muted-foreground/70" />
              </button>

              {showModelMenu && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setShowModelMenu(false)}
                  />
                  <div className="absolute bottom-full right-0 mb-1.5 z-50 w-44 rounded-lg border border-border bg-popover p-1 shadow-md animate-in slide-in-from-bottom-1 duration-100">
                    <button
                      type="button"
                      onClick={() => {
                        setModel("gemini-lite");
                        setShowModelMenu(false);
                      }}
                      className={cn(
                        "flex w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-left text-[11px] font-medium transition-colors hover:bg-muted",
                        model === "gemini-lite" ? "text-foreground bg-muted" : "text-muted-foreground"
                      )}
                    >
                      <Sparkles className="h-3.5 w-3.5 text-emerald-500" />
                      <span>Gemini 3.1 Flash Lite</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setModel("gemma");
                        setShowModelMenu(false);
                      }}
                      className={cn(
                        "flex w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-left text-[11px] font-medium transition-colors hover:bg-muted",
                        model === "gemma" ? "text-foreground bg-muted" : "text-muted-foreground"
                      )}
                    >
                      <span>🦙</span>
                      <span>Gemma 4</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="flex gap-2 items-end">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                editor?.getSelected()
                  ? "Tulis instruksi untuk mengubah komponen terpilih..."
                  : "Deskripsikan section yang ingin Anda buat..."
              }
              className="flex-1 min-h-[44px] max-h-24 resize-none text-xs rounded-xl focus-visible:ring-2 focus-visible:ring-primary focus-visible:border-primary transition-all border-border"
              rows={1}
              disabled={loading}
            />
            <Button
              onClick={() => handleSend()}
              disabled={loading || !input.trim()}
              size="icon"
              className={cn(
                "rounded-xl h-[44px] w-[44px] shrink-0 bg-primary hover:bg-primary/90 text-primary-foreground transition-all shadow-md active:translate-y-px",
                (loading || !input.trim()) && "bg-muted text-muted-foreground opacity-60 pointer-events-none"
              )}
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
