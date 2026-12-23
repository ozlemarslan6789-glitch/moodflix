"use client";

import { AlertCircle, RotateCcw, Send, ShieldCheck, Sparkles, Trash2 } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { MAX_CHAT_HISTORY_ITEMS, MAX_CHAT_MESSAGE_LENGTH } from "@/lib/constants";
import type { ChatHistoryItem } from "@/lib/schemas";

interface ChatPanelProps {
  movie: {
    id: number;
    title: string;
    year: number | null;
  };
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  isStreaming?: boolean;
}

const STARTER_PROMPTS = [
  "Filmin atmosferi ve görsel dili nasıl?",
  "Oyunculuklar ve yönetmenlik hakkında ne dersin?",
  "Müzikleri ve temposu nasıl bir his veriyor?",
  "İzlemeden önce bilmem gereken genel bir tema var mı?",
] as const;

export function ChatPanel({ movie }: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const [requestError, setRequestError] = useState<{
    message: string;
    failedPrompt: string;
  } | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);

  const inputId = useId();
  const counterId = useId();
  const errorId = useId();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const listEndRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, isStreaming]);

  const sendMessage = useCallback(
    async (rawText: string, baseMessages?: ChatMessage[]) => {
      const trimmed = rawText.trim();
      if (!trimmed) {
        setValidationError("Lütfen bir soru yazın.");
        textareaRef.current?.focus();
        return;
      }

      if (trimmed.length > MAX_CHAT_MESSAGE_LENGTH) {
        setValidationError(`Mesaj en fazla ${MAX_CHAT_MESSAGE_LENGTH} karakter olabilir.`);
        textareaRef.current?.focus();
        return;
      }

      setValidationError(null);
      setRequestError(null);
      abortControllerRef.current?.abort();

      const controller = new AbortController();
      abortControllerRef.current = controller;

      const currentHistorySource = baseMessages ?? messages;
      const history: ChatHistoryItem[] = currentHistorySource
        .filter((item) => item.content.trim().length > 0 && !item.isStreaming)
        .slice(-MAX_CHAT_HISTORY_ITEMS)
        .map((item) => ({
          role: item.role,
          content: item.content,
        }));

      const userMessageId = `user-${Date.now()}`;
      const assistantMessageId = `assistant-${Date.now()}`;

      setMessages([
        ...currentHistorySource,
        { id: userMessageId, role: "user", content: trimmed },
        { id: assistantMessageId, role: "assistant", content: "", isStreaming: true },
      ]);
      setInput("");
      setIsStreaming(true);

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            movieId: movie.id,
            message: trimmed,
            history,
          }),
          signal: controller.signal,
        });

        if (!response.ok || !response.body) {
          const payload: unknown = await response.json().catch(() => null);
          const apiError =
            payload &&
            typeof payload === "object" &&
            "error" in payload &&
            typeof payload.error === "string"
              ? payload.error
              : "Yanıt alınırken bir sorun oluştu. Lütfen tekrar deneyin.";

          setMessages((prev) => prev.filter((item) => item.id !== assistantMessageId));
          setRequestError({ message: apiError, failedPrompt: trimmed });
          return;
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let accumulated = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          accumulated += decoder.decode(value, { stream: true });
          const snapshot = accumulated;
          setMessages((prev) =>
            prev.map((item) =>
              item.id === assistantMessageId ? { ...item, content: snapshot } : item
            )
          );
        }

        const trailing = decoder.decode();
        if (trailing) {
          accumulated += trailing;
        }

        const finalContent = accumulated.trim();
        if (!finalContent) {
          setMessages((prev) => prev.filter((item) => item.id !== assistantMessageId));
          setRequestError({
            message: "Boş yanıt alındı. Lütfen tekrar deneyin.",
            failedPrompt: trimmed,
          });
          return;
        }

        setMessages((prev) =>
          prev.map((item) =>
            item.id === assistantMessageId
              ? { ...item, content: finalContent, isStreaming: false }
              : item
          )
        );
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setMessages((prev) => prev.filter((item) => item.id !== assistantMessageId));
        setRequestError({
          message: "Bağlantı kesildi. İnternet bağlantınızı kontrol edip tekrar deneyin.",
          failedPrompt: trimmed,
        });
      } finally {
        setIsStreaming(false);
      }
    },
    [messages, movie.id]
  );

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isStreaming) {
      void sendMessage(input);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      if (!isStreaming) {
        void sendMessage(input);
      }
    }
  };

  const handleRetry = () => {
    if (!requestError || isStreaming) return;
    const withoutLastUser =
      messages.length > 0 && messages[messages.length - 1]?.role === "user"
        ? messages.slice(0, -1)
        : messages;
    void sendMessage(requestError.failedPrompt, withoutLastUser);
  };

  const handleClearChat = () => {
    abortControllerRef.current?.abort();
    setMessages([]);
    setValidationError(null);
    setRequestError(null);
    setIsStreaming(false);
  };

  const remaining = MAX_CHAT_MESSAGE_LENGTH - input.length;
  const isNearLimit = remaining <= 50;

  return (
    <section
      aria-label="Spoiler'sız film sohbeti"
      className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 bg-muted/40 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2 text-sm font-semibold text-card-foreground">
          <Sparkles className="size-4 text-primary" aria-hidden="true" />
          <span>{movie.title} Hakkında Sor</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {messages.length > 0 ? (
            <button
              type="button"
              onClick={handleClearChat}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-border bg-background px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
              <span>Yeni Sohbet</span>
            </button>
          ) : null}
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
            <ShieldCheck className="size-3.5" aria-hidden="true" />
            <span>Bu sohbet spoiler vermez</span>
          </span>
        </div>
      </div>

      <div
        aria-live="polite"
        className="flex min-h-72 max-h-[30rem] flex-col gap-4 overflow-y-auto px-4 py-5 sm:px-6"
      >
        {messages.length === 0 ? (
          <div className="my-auto flex flex-col items-center justify-center py-6 text-center">
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
              Filmi izlemeden önce atmosferi, oyunculukları, yönetmenliği, müzikleri veya genel
              temaları hakkında merak ettiklerini sorabilirsin.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={isStreaming}
                  onClick={() => void sendMessage(prompt)}
                  className="inline-flex min-h-10 cursor-pointer items-center rounded-full border border-border bg-secondary/80 px-3.5 py-2 text-left text-xs font-medium text-secondary-foreground transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((message) => {
            const isUser = message.role === "user";
            const showTyping = message.isStreaming && message.content.length === 0;
            return (
              <div
                key={message.id}
                className={`flex w-full ${isUser ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap sm:max-w-[78%] ${
                    isUser
                      ? "bg-primary text-primary-foreground"
                      : "border border-border bg-muted/60 text-foreground"
                  }`}
                >
                  {showTyping ? (
                    <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                      <span className="size-1.5 animate-pulse rounded-full bg-current" />
                      <span className="size-1.5 animate-pulse rounded-full bg-current [animation-delay:150ms]" />
                      <span className="size-1.5 animate-pulse rounded-full bg-current [animation-delay:300ms]" />
                      <span className="ml-1 text-xs font-medium">Yazıyor...</span>
                    </span>
                  ) : (
                    <>
                      {message.content}
                      {message.isStreaming ? (
                        <span
                          aria-hidden="true"
                          className="ml-1 inline-block h-4 w-1.5 animate-pulse rounded-xs bg-primary align-middle"
                        />
                      ) : null}
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}

        {requestError ? (
          <div
            role="alert"
            className="flex flex-col items-start justify-between gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-4 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden="true" />
              <p className="text-xs leading-relaxed text-foreground sm:text-sm">
                {requestError.message}
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleRetry}
              disabled={isStreaming}
              className="shrink-0"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              <span>Tekrar Dene</span>
            </Button>
          </div>
        ) : null}

        <div ref={listEndRef} />
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="border-t border-border/80 bg-background/60 p-4 sm:px-6"
      >
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor={inputId} className="text-xs font-semibold text-foreground">
              Sorunu yaz
            </label>
            <span
              id={counterId}
              aria-live="polite"
              className={`font-mono text-xs tabular-nums ${
                isNearLimit ? "font-semibold text-destructive" : "text-muted-foreground"
              }`}
            >
              {input.length} / {MAX_CHAT_MESSAGE_LENGTH}
            </span>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <textarea
              ref={textareaRef}
              id={inputId}
              name="message"
              rows={2}
              maxLength={MAX_CHAT_MESSAGE_LENGTH}
              value={input}
              onChange={(event) => {
                setInput(event.target.value);
                if (validationError) setValidationError(null);
              }}
              onKeyDown={handleKeyDown}
              placeholder="Örn: Filmin temposu yavaş mı, müzikleri nasıl?"
              aria-invalid={validationError ? "true" : "false"}
              aria-describedby={validationError ? `${counterId} ${errorId}` : counterId}
              disabled={isStreaming}
              className="min-h-14 w-full flex-1 resize-y rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60"
            />
            <Button
              type="submit"
              size="lg"
              disabled={isStreaming}
              className="min-h-11 shrink-0 px-5"
            >
              <Send className="size-4" aria-hidden="true" />
              <span>{isStreaming ? "Yanıtlanıyor..." : "Gönder"}</span>
            </Button>
          </div>

          {validationError ? (
            <p
              id={errorId}
              role="alert"
              className="flex items-center gap-1.5 text-xs font-medium text-destructive"
            >
              <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
              <span>{validationError}</span>
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">
              Enter ile gönder, yeni satır için Shift + Enter kullan.
            </p>
          )}
        </div>
      </form>
    </section>
  );
}
