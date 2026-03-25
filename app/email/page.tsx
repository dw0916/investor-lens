"use client";

import { useState, useRef, useEffect } from "react";
import { Send, Copy, Check, Loader2, Mail, RefreshCw, Paperclip, ChevronDown } from "lucide-react";
import type { ChatMessage } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useLang } from "@/lib/use-lang";

const T = {
  en: {
    welcome: "Hi! I'm your email writing assistant. Tell me who you're writing to and what you want to achieve — I'll craft a professional email for you.",
    starters: [
      "Write a cold outreach email to Marc Andreessen about our fintech startup",
      "Draft a follow-up after a warm intro meeting with a VC",
      "Write an email requesting a second meeting after a pitch",
    ],
    placeholder: "Describe the email you need…",
    hint: "Enter to send · Shift+Enter for new line",
    emailDraft: "Email Draft",
    writing: "Writing…",
    clear: "Clear", copy: "Copy", copied: "Copied!",
    editorEmpty: "Your email will appear here",
    editorEmptyHint: "Ask the assistant to write an email",
    subject: "Subject",
    errorMsg: "Something went wrong. Please try again.",
    emailUpdated: "✉ Email updated in editor →",
    showEmail: "View Email Draft",
  },
  ko: {
    welcome: "안녕하세요! 이메일 작성 도우미입니다. 누구에게, 어떤 목적으로 이메일을 쓰실지 알려주시면 전문적인 이메일을 작성해 드립니다.",
    starters: [
      "Marc Andreessen에게 핀테크 스타트업 콜드 이메일 작성해줘",
      "VC와 첫 미팅 후 후속 이메일 초안 써줘",
      "피치 후 2차 미팅 요청 이메일 써줘",
    ],
    placeholder: "어떤 이메일이 필요한지 설명해주세요…",
    hint: "Enter로 전송 · Shift+Enter 줄바꿈",
    emailDraft: "이메일 초안",
    writing: "작성 중…",
    clear: "초기화", copy: "복사", copied: "복사됨!",
    editorEmpty: "이메일이 여기에 표시됩니다",
    editorEmptyHint: "채팅에서 이메일 작성을 요청해보세요",
    subject: "제목",
    errorMsg: "오류가 발생했습니다. 다시 시도해주세요.",
    emailUpdated: "✉ 이메일 초안이 업데이트됐습니다 →",
    showEmail: "이메일 초안 보기",
  },
};

function genId() { return Math.random().toString(36).slice(2, 9); }
function genSession() { return `s_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`; }

export default function EmailPage() {
  const { lang } = useLang();
  const t = T[lang];

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [emailContent, setEmailContent] = useState("");
  const [emailSubject, setEmailSubject] = useState("");
  const [copied, setCopied] = useState(false);
  const [sessionId] = useState(genSession);
  const [showEmailPanel, setShowEmailPanel] = useState(false); // mobile toggle
  const bottomRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setMessages([{ id: "welcome", role: "assistant", content: t.welcome, timestamp: Date.now() }]);
  }, [lang]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = `${Math.min(ta.scrollHeight, 120)}px`;
  }, [input]);

  async function sendMessage(overrideText?: string) {
    const text = (overrideText ?? input).trim();
    if (!text || sending) return;

    const userMsg: ChatMessage = { id: genId(), role: "user", content: text, timestamp: Date.now() };
    const assistantId = genId();
    const assistantMsg: ChatMessage = { id: assistantId, role: "assistant", content: "", timestamp: Date.now() };
    const updatedMessages = [...messages, userMsg];

    setMessages([...updatedMessages, assistantMsg]);
    setInput("");
    setSending(true);

    try {
      const res = await fetch("/api/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: updatedMessages, sessionId, lang,
          systemContext: emailContent ? `Current draft:\n${emailContent}` : "",
        }),
      });

      const rawText = await res.text();
      let full = "";
      let parsedEmail = "";
      let parsedSubject = "";

      for (const line of rawText.split("\n")) {
        if (!line.startsWith("data: ")) continue;
        try {
          const payload = JSON.parse(line.slice(6));
          if (payload.chunk) full += payload.chunk;
          if (payload.error) full = t.errorMsg;
          if (payload.done) {
            if (payload.emailContent) parsedEmail = payload.emailContent;
            if (payload.subject) parsedSubject = payload.subject;
          }
        } catch { /* skip */ }
      }

      // Client-side fallback: extract email if server didn't send emailContent
      if (!parsedEmail) {
        const markerMatch = full.match(/---EMAIL---([\s\S]*?)---END---/);
        if (markerMatch) {
          parsedEmail = markerMatch[1].trim();
        } else {
          // Model output email without markers — grab from Subject: line onwards
          const subjectIdx = full.search(/^Subject:\s*.+/m);
          if (subjectIdx !== -1) parsedEmail = full.slice(subjectIdx).trim();
        }
        if (parsedEmail) {
          const sm = parsedEmail.match(/^Subject:\s*(.+)/m);
          parsedSubject = sm ? sm[1].trim() : "";
        }
      }

      // Strip email block from chat display
      let visible = full.replace(/---EMAIL---[\s\S]*?---END---/g, `[${t.emailUpdated}]`).trim();
      if (parsedEmail && !full.includes("---EMAIL---")) {
        const subjectIdx = full.search(/^Subject:\s*.+/m);
        if (subjectIdx !== -1) {
          const before = full.slice(0, subjectIdx).trim();
          visible = before ? `${before}\n\n[${t.emailUpdated}]` : `[${t.emailUpdated}]`;
        }
      }

      setMessages((prev) => prev.map((m) => m.id === assistantId ? { ...m, content: visible } : m));
      if (parsedEmail) {
        setEmailContent(parsedEmail);
        if (parsedSubject) setEmailSubject(parsedSubject);
        setShowEmailPanel(true);
      }
    } catch {
      setMessages((prev) => prev.map((m) => m.id === assistantId ? { ...m, content: t.errorMsg } : m));
    } finally {
      setSending(false);
    }
  }

  function getVisible(content: string) {
    return content.replace(/---EMAIL---[\s\S]*?---END---/g, `[${t.emailUpdated}]`).trim();
  }

  function handleCopy() {
    if (!emailContent) return;
    navigator.clipboard.writeText(emailContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleFile(file: File) {
    const fd = new FormData();
    fd.append("file", file); fd.append("sessionId", sessionId);
    try {
      await fetch("/api/upload", { method: "POST", body: fd });
      setMessages((prev) => [...prev, { id: genId(), role: "user", content: `[Attached: ${file.name}]`, timestamp: Date.now() }]);
    } catch { /* silent */ }
  }

  return (
    <div className="flex h-[calc(100vh-64px)] flex-col lg:flex-row">

      {/* Mobile: email panel toggle button */}
      {emailContent && (
        <div className="flex items-center justify-between border-b border-indigo-100 bg-indigo-50 px-4 py-2 lg:hidden">
          <span className="text-xs font-medium text-indigo-700">{emailSubject || t.emailDraft}</span>
          <button
            type="button"
            onClick={() => setShowEmailPanel(!showEmailPanel)}
            className="flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-medium text-white"
          >
            {t.showEmail}
            <ChevronDown className={cn("h-3 w-3 transition-transform", showEmailPanel && "rotate-180")} />
          </button>
        </div>
      )}

      {/* Mobile email panel (collapsible) */}
      {showEmailPanel && emailContent && (
        <div className="max-h-64 overflow-y-auto border-b border-gray-100 bg-white px-4 py-3 lg:hidden">
          {emailSubject && (
            <div className="mb-2 flex items-baseline gap-2">
              <span className="text-xs font-medium uppercase tracking-wide text-gray-400">{t.subject}</span>
              <span className="text-sm font-semibold text-gray-900">{emailSubject}</span>
            </div>
          )}
          <pre className="whitespace-pre-wrap font-sans text-xs leading-6 text-gray-700">
            {emailContent.replace(/^Subject:.*\n\n?/, "")}
          </pre>
          <button type="button" onClick={handleCopy} className="mt-2 flex items-center gap-1 text-xs text-indigo-600">
            {copied ? <><Check className="h-3 w-3" />{t.copied}</> : <><Copy className="h-3 w-3" />{t.copy}</>}
          </button>
        </div>
      )}

      {/* ── Chat panel ── */}
      <div className="flex flex-1 flex-col lg:w-[42%] lg:flex-none lg:border-r lg:border-gray-100">
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 sm:px-5 sm:py-5 sm:space-y-4">
          {messages.map((msg) => (
            <div key={msg.id} className={cn("flex", msg.role === "user" ? "justify-end" : "justify-start")}>
              {msg.role === "assistant" && (
                <div className="mr-2 mt-1 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-indigo-600 sm:h-7 sm:w-7">
                  <Mail className="h-3 w-3 text-white sm:h-3.5 sm:w-3.5" />
                </div>
              )}
              <div className={cn(
                "max-w-[82%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed sm:max-w-[78%] sm:px-4",
                msg.role === "user"
                  ? "rounded-tr-sm bg-indigo-600 text-white"
                  : "rounded-tl-sm bg-white text-gray-800 shadow-sm ring-1 ring-gray-100"
              )}>
                {msg.content ? (
                  <p className="whitespace-pre-wrap">{getVisible(msg.content)}</p>
                ) : (
                  <div className="flex items-center gap-1 py-0.5">
                    {[0, 150, 300].map((d) => (
                      <div key={d} className="h-1.5 w-1.5 animate-bounce rounded-full bg-gray-300" style={{ animationDelay: `${d}ms` }} />
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        {/* Starter prompts */}
        {messages.length === 1 && (
          <div className="px-4 pb-2 space-y-1.5 sm:px-5">
            {t.starters.map((p) => (
              <button key={p} type="button" onClick={() => sendMessage(p)}
                className="w-full rounded-xl border border-dashed border-gray-200 px-3 py-2 text-left text-xs text-gray-500 transition-colors hover:border-indigo-300 hover:text-indigo-600">
                {p}
              </button>
            ))}
          </div>
        )}

        {/* Input */}
        <div className="border-t border-gray-100 bg-white px-3 py-2.5 sm:px-4 sm:py-3">
          <div className="flex items-end gap-2 rounded-2xl border border-gray-200 bg-gray-50 px-3 py-2 focus-within:border-indigo-400 focus-within:ring-4 focus-within:ring-indigo-50 transition-all">
            <button type="button" onClick={() => fileInputRef.current?.click()}
              className="mb-0.5 text-gray-400 hover:text-indigo-500 transition-colors">
              <Paperclip className="h-4 w-4" />
            </button>
            <input type="file" ref={fileInputRef} className="hidden" onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])} />
            <textarea ref={textareaRef} rows={1} value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
              placeholder={t.placeholder}
              className="flex-1 resize-none bg-transparent text-sm outline-none placeholder:text-gray-400"
              style={{ minHeight: "22px", maxHeight: "120px" }} />
            <button type="button" onClick={() => sendMessage()} disabled={sending || !input.trim()}
              className="mb-0.5 flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-white transition-all hover:bg-indigo-700 disabled:opacity-40">
              {sending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
            </button>
          </div>
          <p className="mt-1 text-center text-[10px] text-gray-400 sm:text-[11px]">{t.hint}</p>
        </div>
      </div>

      {/* ── Email editor (desktop only) ── */}
      <div className="hidden flex-1 flex-col bg-white lg:flex">
        <div className="flex h-14 items-center justify-between border-b border-gray-100 px-6">
          <div className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-gray-400" />
            <span className="text-sm font-medium text-gray-700">{t.emailDraft}</span>
            {sending && (
              <span className="flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-xs text-indigo-600">
                <Loader2 className="h-2.5 w-2.5 animate-spin" />{t.writing}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => { setEmailContent(""); setEmailSubject(""); }}
              className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-gray-500 hover:bg-gray-50">
              <RefreshCw className="h-3 w-3" />{t.clear}
            </button>
            <button type="button" onClick={handleCopy} disabled={!emailContent}
              className="flex items-center gap-1.5 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40">
              {copied ? <><Check className="h-3 w-3 text-emerald-500" />{t.copied}</> : <><Copy className="h-3 w-3" />{t.copy}</>}
            </button>
          </div>
        </div>
        {emailSubject && (
          <div className="border-b border-gray-100 px-8 py-3">
            <div className="flex items-baseline gap-3">
              <span className="text-xs font-medium uppercase tracking-wide text-gray-400">{t.subject}</span>
              <span className="text-sm font-semibold text-gray-900">{emailSubject}</span>
            </div>
          </div>
        )}
        <div className="flex-1 overflow-y-auto px-8 py-6">
          {emailContent ? (
            <pre className="whitespace-pre-wrap font-sans text-sm leading-7 text-gray-800">
              {emailContent.replace(/^Subject:.*\n\n?/, "")}
            </pre>
          ) : (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-50">
                <Mail className="h-6 w-6 text-gray-300" />
              </div>
              <p className="text-sm font-medium text-gray-400">{t.editorEmpty}</p>
              <p className="mt-1 text-xs text-gray-300">{t.editorEmptyHint}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
