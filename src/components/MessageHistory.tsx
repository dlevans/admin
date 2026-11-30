import { useEffect, useState } from "react";
import { api, Channel, OutboundMessage } from "../api";
import MessageList from "./MessageList";

/**
 * Sent messages, newest first, one page at a time: loads `pageSize` and only fetches more
 * when someone clicks "Show more". Change `refreshKey` (e.g. after sending) to start over.
 */
export default function MessageHistory({
  channel,
  pageSize = 10,
  refreshKey,
}: {
  channel?: Channel;
  pageSize?: number;
  refreshKey?: unknown;
}) {
  const [messages, setMessages] = useState<OutboundMessage[] | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    setLoading(true);
    setError(null);
    setMessages(null);
    api
      .messages(channel, pageSize)
      .then((page) => {
        if (!current) return;
        setMessages(page);
        setHasMore(page.length === pageSize);
      })
      .catch((e: Error) => current && setError(e.message))
      .finally(() => current && setLoading(false));
    return () => {
      current = false;
    };
  }, [channel, pageSize, refreshKey]);

  const showMore = async () => {
    if (!messages?.length) return;
    setLoading(true);
    setError(null);
    try {
      const page = await api.messages(channel, pageSize, messages[messages.length - 1].id);
      const known = new Set(messages.map((m) => m.id));
      const fresh = page.filter((m) => !known.has(m.id));
      setMessages([...messages, ...fresh]);
      // No new ones means an older API that ignores before_id: stop rather than repeat page 1.
      setHasMore(page.length === pageSize && fresh.length > 0);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {error && <div className="alert error">{error}</div>}
      {messages === null ? (
        loading && <p className="muted">Loading…</p>
      ) : (
        <>
          <MessageList messages={messages} onDeleted={(id) => setMessages((list) => (list ?? []).filter((m) => m.id !== id))} />
          {hasMore && (
            <div className="show-more">
              <button onClick={showMore} disabled={loading}>
                {loading ? "Loading…" : "Show more"}
              </button>
            </div>
          )}
        </>
      )}
    </>
  );
}
