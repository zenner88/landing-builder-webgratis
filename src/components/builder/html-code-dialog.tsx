"use client";

import { useState, useEffect, useRef } from "react";
import { Check, Code2, Copy, Sparkles, Trash2 } from "lucide-react";
import { useTheme } from "next-themes";
import Editor, { type OnMount } from "@monaco-editor/react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface HtmlCodeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialCode: string;
  onSave: (newCode: string) => void;
}

const SNIPPETS = [
  {
    label: "+ Iframe Embed",
    code: `<div style="position: relative; width: 100%; padding-top: 56.25%;">\n  <iframe src="https://example.com" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; border: 0;" allowfullscreen></iframe>\n</div>`,
  },
  {
    label: "+ Div Card",
    code: `<div style="padding: 24px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; text-align: center;">\n  <h3 style="margin: 0 0 8px 0; font-size: 18px; font-weight: 700;">Judul Card</h3>\n  <p style="margin: 0; color: #64748b; font-size: 14px;">Teks konten kartu custom di sini...</p>\n</div>`,
  },
  {
    label: "+ Script Tag",
    code: `<script>\n  // Masukkan script custom atau tracking event di sini\n  console.log("Custom script loaded");\n</script>`,
  },
];

export function HtmlCodeDialog({
  open,
  onOpenChange,
  initialCode,
  onSave,
}: HtmlCodeDialogProps) {
  const [code, setCode] = useState(initialCode);
  const [copied, setCopied] = useState(false);
  const editorRef = useRef<Parameters<OnMount>[0] | null>(null);
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    if (open) {
      setCode(initialCode);
      setCopied(false);
    }
  }, [open, initialCode]);

  const handleEditorDidMount: OnMount = (editor) => {
    editorRef.current = editor;
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const handleFormat = () => {
    if (editorRef.current) {
      editorRef.current.getAction("editor.action.formatDocument")?.run();
    }
  };

  const insertSnippet = (snippet: string) => {
    if (editorRef.current) {
      const selection = editorRef.current.getSelection();
      if (selection) {
        editorRef.current.executeEdits("snippet", [
          {
            range: selection,
            text: snippet,
            forceMoveMarkers: true,
          },
        ]);
        editorRef.current.focus();
        return;
      }
    }
    setCode((prev) => (prev ? prev + "\n\n" + snippet : snippet));
  };

  const lineCount = code ? code.split("\n").length : 1;
  const charCount = code.length;
  const monacoTheme = resolvedTheme === "dark" ? "vs-dark" : "light";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl gap-0 p-0 sm:max-w-4xl overflow-hidden shadow-2xl">
        {/* Header */}
        <DialogHeader className="border-b border-border/80 px-6 py-4 bg-muted/20">
          <div className="flex items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
              <Code2 className="size-4" />
            </div>
            <div>
              <DialogTitle className="text-base font-semibold text-foreground">
                Edit Kode HTML / Embed
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Tulis atau tempel kode HTML mentah, script embed (misal: Google Maps, widget pihak ketiga), atau snippet custom.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Snippets & Quick Actions Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 bg-muted/10 px-6 py-2">
          <div className="flex items-center gap-1.5 overflow-x-auto py-0.5 text-xs">
            <span className="text-[11px] font-medium text-muted-foreground mr-1">
              Template Cepat:
            </span>
            {SNIPPETS.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => insertSnippet(s.code)}
                className="rounded-md border border-border/70 bg-background px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition hover:border-primary/50 hover:text-foreground active:scale-95"
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleFormat}
              className="h-7 gap-1 px-2.5 text-[11px] font-medium"
              title="Rapikan indentasi dan format kode HTML"
            >
              <Sparkles className="size-3 text-emerald-500" />
              <span>Format</span>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleCopy}
              className="h-7 gap-1 px-2 text-[11px] text-muted-foreground hover:text-foreground"
            >
              {copied ? (
                <>
                  <Check className="size-3 text-emerald-500" />
                  <span className="text-emerald-600 dark:text-emerald-400">Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="size-3" />
                  <span>Salin</span>
                </>
              )}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setCode("");
                if (editorRef.current) {
                  editorRef.current.setValue("");
                }
              }}
              className="h-7 gap-1 px-2 text-[11px] text-muted-foreground hover:text-destructive"
              title="Bersihkan editor"
            >
              <Trash2 className="size-3" />
              <span>Hapus</span>
            </Button>
          </div>
        </div>

        {/* Monaco Code Editor Area */}
        <div className="relative border-b border-border/60 bg-background">
          <Editor
            height="380px"
            defaultLanguage="html"
            language="html"
            value={code}
            theme={monacoTheme}
            onChange={(val) => setCode(val || "")}
            onMount={handleEditorDidMount}
            loading={
              <div className="flex h-[380px] items-center justify-center text-xs text-muted-foreground">
                Memuat editor kode...
              </div>
            }
            options={{
              minimap: { enabled: false },
              fontSize: 13,
              lineNumbers: "on",
              scrollBeyondLastLine: false,
              automaticLayout: true,
              tabSize: 2,
              wordWrap: "on",
              formatOnPaste: true,
              renderLineHighlight: "all",
              quickSuggestions: true,
              suggestOnTriggerCharacters: true,
              padding: { top: 12, bottom: 12 },
              fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
            }}
          />

          <div className="flex items-center justify-between border-t border-border/40 bg-muted/15 px-4 py-1.5 text-[11px] text-muted-foreground">
            <span>{lineCount} baris &bull; {charCount} karakter</span>
          </div>
        </div>

        {/* Footer */}
        <DialogFooter className="m-0 border-t border-border/80 px-6 py-4 bg-muted/20 sm:justify-end gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="h-9 px-4 text-xs font-medium"
          >
            Batal
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => onSave(code)}
            className="h-9 gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white dark:bg-emerald-500 dark:hover:bg-emerald-600 px-4 text-xs font-semibold shadow-sm transition"
          >
            <Check className="size-4" />
            Terapkan Perubahan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
