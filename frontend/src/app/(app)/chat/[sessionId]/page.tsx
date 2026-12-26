"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { CHAT_SESSIONS_QUERY_KEY } from "@/components/chat/ChatSessionList";
import { Composer } from "@/components/chat/Composer";
import type { DisplayMessage } from "@/components/chat/MessageBubble";
import { MessageList } from "@/components/chat/MessageList";
import { LoadError } from "@/components/ui/LoadError";
import { Skeleton } from "@/components/ui/Skeleton";
import { fetchSession, removeBookmark, removeFeedback, upsertBookmark, upsertFeedback } from "@/lib/chat/api";
import { streamChatReply } from "@/lib/chat/stream";
import { useInspectorSelection } from "@/lib/inspector/SelectionProvider";
import type { Citation } from "@/lib/knowledge/api";

function sessionQueryKey(sessionId: string) {
  return ["chat", "session", sessionId] as const;
}

/**
 * One conversation: the message list and the composer.
 *
 * Messages start from `GET /v1/chat/sessions/{id}` and, from that point on,
 * are owned by local state — a background refetch of the same query must not
 * clobber a reply that is still streaming in, so the server response only
 * seeds state once per session id (`loadedFor`) rather than on every render.
 */
export default function ChatSessionPage() {
  const params = useParams<{ sessionId: string }>();
  const sessionId = params.sessionId;
  const queryClient = useQueryClient();
  const { select, selection } = useInspectorSelection();

  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: sessionQueryKey(sessionId),
    queryFn: ({ signal }) => fetchSession(sessionId, signal),
  });

  const [messages, setMessages] = useState<DisplayMessage[]>([]);
  const [streaming, setStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const loadedFor = useRef<string | null>(null);
  // True once the user has sent a message in this session before the initial
  // `GET /v1/chat/sessions/{id}` resolved — a brand-new session's first send
  // races that request, and if it wins, its response describes the session
  // as it was *before* the send (no messages yet). Without this guard the
  // seeding effect below would still fire once that stale response arrives,
  // silently wiping the just-sent turn back to empty even though it is
  // already durable server-side (found via `organize.spec.ts`, which creates
  // enough concurrent load right before sending that the race reliably lost).
  const sentBeforeLoad = useRef(false);

  // Reset per session, in the same effect and in this order, so a session
  // switch cannot run the seeding effect below against the *previous*
  // session's leftover `sentBeforeLoad`/`loadedFor` state.
  useEffect(() => {
    loadedFor.current = null;
    sentBeforeLoad.current = false;
    // Abandon an in-flight stream when the user navigates to a different
    // session, so tokens for a conversation nobody is looking at do not keep
    // arriving and do not leave the composer stuck disabled.
    return () => abortRef.current?.abort();
  }, [sessionId]);

  useEffect(() => {
    if (data === undefined || loadedFor.current === sessionId || sentBeforeLoad.current) return;
    loadedFor.current = sessionId;
    const citations = data.citations ?? [];
    setMessages(
      data.messages.map((message) => ({
        id: message.id,
        role: message.role === "user" ? "user" : "assistant",
        content: message.content,
        createdAt: message.created_at,
        flow: message.flow,
        routeReason: message.router_rationale,
        citations: citations.filter((c) => c.message_id === message.id),
        bookmarked: message.bookmarked,
        feedback: message.feedback,
      })),
    );
  }, [data, sessionId]);

  function handleSend(content: string): void {
    sentBeforeLoad.current = true;
    const userMessageId = `pending-user-${crypto.randomUUID()}`;
    const assistantMessageId = `pending-assistant-${crypto.randomUUID()}`;

    setMessages((prev) => [
      ...prev,
      { id: userMessageId, role: "user", content, justSent: true, createdAt: new Date().toISOString() },
      { id: assistantMessageId, role: "assistant", content: "", streaming: true },
    ]);
    setStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    void streamChatReply(
      sessionId,
      content,
      {
        onRoute: ({ flow, reason }) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMessageId ? { ...m, flow, routeReason: reason } : m,
            ),
          );
        },
        onToken: (text) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMessageId ? { ...m, content: m.content + text } : m,
            ),
          );
        },
        onDone: (message, nl2sql, tool) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMessageId
                ? {
                    id: message.id,
                    role: "assistant",
                    content: message.content,
                    createdAt: message.created_at,
                    flow: message.flow,
                    routeReason: message.router_rationale,
                    nl2sql,
                    tool,
                  }
                : m,
            ),
          );
          setStreaming(false);
          void queryClient.invalidateQueries({ queryKey: CHAT_SESSIONS_QUERY_KEY });
          // Citations are written server-side after the stream completes, so
          // they are not in the `done` frame — refetch the session to pick
          // them up, and let the effect above re-seed only if this is a
          // different session (it is not, so state is preserved).
          void queryClient
            .invalidateQueries({ queryKey: sessionQueryKey(sessionId) })
            .then(async () => {
              const refreshed = await queryClient.fetchQuery({
                queryKey: sessionQueryKey(sessionId),
                queryFn: ({ signal }) => fetchSession(sessionId, signal),
              });
              const forMessage = (refreshed.citations ?? []).filter(
                (c) => c.message_id === message.id,
              );
              if (forMessage.length > 0) {
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === message.id ? { ...m, citations: forMessage } : m,
                  ),
                );
              }
            });
        },
        onError: (message) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMessageId
                ? m.content.length > 0
                  ? { ...m, content: `${m.content}\n\nThe answer was cut off: ${message}`, streaming: false }
                  : { ...m, content: message, streaming: false, failed: true }
                : m,
            ),
          );
          setStreaming(false);
        },
      },
      controller.signal,
    );
  }

  function handleStop(): void {
    abortRef.current?.abort();
    setMessages((current) =>
      current.map((message) =>
        message.streaming === true
          ? {
              ...message,
              content:
                message.content.length > 0
                  ? `${message.content}\n\nGeneration stopped.`
                  : "Generation stopped.",
              streaming: false,
            }
          : message,
      ),
    );
    setStreaming(false);
  }

  function handleCitationClick(citation: Citation): void {
    const message = messages.find((item) => item.id === citation.message_id);
    if (!message) return;
    select({
      kind: "citation",
      message: {
        id: message.id,
        content: message.content,
        citations: message.citations ?? [],
        nl2sql: message.nl2sql,
      },
      citation,
    });
  }

  function handleToggleBookmark(message: DisplayMessage): void {
    const nextBookmarked = message.bookmarked !== true;
    // Optimistic: the toggle should feel instant, and a failed request is
    // rare enough that reverting on catch is simpler than a pending state.
    setMessages((prev) =>
      prev.map((m) => (m.id === message.id ? { ...m, bookmarked: nextBookmarked } : m)),
    );
    const request = nextBookmarked ? upsertBookmark(message.id) : removeBookmark(message.id);
    setMessages((prev) => prev.map((m) => (m.id === message.id ? { ...m, actionError: undefined } : m)));
    request.catch(() => {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === message.id
            ? {
                ...m,
                bookmarked: !nextBookmarked,
                actionError: nextBookmarked
                  ? "The bookmark was not saved. Try again."
                  : "The bookmark was not removed. Try again.",
              }
            : m,
        ),
      );
    });
  }

  function handleRate(
    message: DisplayMessage,
    rating: "up" | "down" | null,
    comment?: string,
  ): void {
    const previous = message.feedback;
    setMessages((prev) =>
      prev.map((m) => (m.id === message.id ? { ...m, feedback: rating, actionError: undefined } : m)),
    );
    const request =
      rating === null ? removeFeedback(message.id) : upsertFeedback(message.id, rating, comment);
    request.catch(() => {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === message.id
            ? { ...m, feedback: previous, actionError: "Your rating was not saved. Try again." }
            : m,
        ),
      );
    });
  }

  /** Ask the question behind a failed answer again, as a new turn. */
  function handleRetry(failed: DisplayMessage): void {
    const index = messages.findIndex((m) => m.id === failed.id);
    const question = messages
      .slice(0, index)
      .reverse()
      .find((m) => m.role === "user");
    if (question !== undefined && !streaming) handleSend(question.content);
  }

  function handleMessageSelect(message: DisplayMessage): void {
    select({
      kind: "message",
      message: {
        id: message.id,
        content: message.content,
        citations: message.citations ?? [],
        nl2sql: message.nl2sql,
      },
    });
  }

  return (
    <div className="chat-session flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto scrollbar-thin">
        {/* How far through the conversation the reader is: a hairline pinned
            to the top of the pane it measures (globals.css, `scroll-progress`). */}
        <div aria-hidden="true" className="sticky top-0 z-10 h-0">
          <span className="scroll-progress" />
        </div>
        {isPending ? (
          // Shaped like what is coming: a query line, then paragraphs of text.
          <div className="flex flex-col gap-3 px-4 py-6 sm:px-6" role="status" aria-label="Loading the conversation">
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="mt-3 h-4 w-full max-w-[var(--measure-reading)]" />
            <Skeleton className="h-4 w-11/12 max-w-[var(--measure-reading)]" />
            <Skeleton className="h-4 w-3/4 max-w-[var(--measure-reading)]" />
          </div>
        ) : isError && messages.length === 0 ? (
          <div className="px-4 py-6 sm:px-6">
            <LoadError what="This conversation" error={error} onRetry={() => void refetch()} />
          </div>
        ) : (
          <MessageList
            messages={messages}
            onCitationClick={handleCitationClick}
            onMessageSelect={handleMessageSelect}
            onToggleBookmark={handleToggleBookmark}
            onRate={handleRate}
            onRetry={handleRetry}
            selectedCitationId={selection?.kind === "citation" ? selection.citation.id : undefined}
          />
        )}
      </div>
      <Composer
        onSend={handleSend}
        onStop={handleStop}
        streaming={streaming}
      />
    </div>
  );
}
