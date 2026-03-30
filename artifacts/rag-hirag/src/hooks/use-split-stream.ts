import { useState, useCallback, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  getGetOpenaiConversationQueryKey,
  getListOpenaiConversationsQueryKey,
} from "@workspace/api-client-react";

interface StreamBothParams {
  conversationId: number;
  content: string;
}

async function streamModel(
  conversationId: number,
  content: string,
  model: "rag" | "hirag",
  onChunk: (text: string) => void,
  signal: AbortSignal
) {
  const response = await fetch(`/api/openai/conversations/${conversationId}/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content, model }),
    signal,
  });

  if (!response.ok || !response.body) return;

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split("\n\n");
    buffer = parts.pop() || "";
    for (const part of parts) {
      if (part.startsWith("data: ")) {
        const jsonStr = part.slice(6).trim();
        if (!jsonStr || jsonStr === "[DONE]") continue;
        try {
          const data = JSON.parse(jsonStr);
          if (data.content) onChunk(data.content);
        } catch {}
      }
    }
  }
}

export function useSplitStream() {
  const queryClient = useQueryClient();
  const [ragContent, setRagContent] = useState("");
  const [hiragContent, setHiragContent] = useState("");
  const [isStreamingRag, setIsStreamingRag] = useState(false);
  const [isStreamingHirag, setIsStreamingHirag] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const isStreaming = isStreamingRag || isStreamingHirag;

  const streamBoth = useCallback(
    async ({ conversationId, content }: StreamBothParams) => {
      if (isStreaming) return;

      abortRef.current = new AbortController();
      const signal = abortRef.current.signal;

      setRagContent("");
      setHiragContent("");
      setIsStreamingRag(true);
      setIsStreamingHirag(true);

      const ragPromise = streamModel(
        conversationId,
        content,
        "rag",
        (chunk) => setRagContent((prev) => prev + chunk),
        signal
      ).finally(() => setIsStreamingRag(false));

      const hiragPromise = streamModel(
        conversationId,
        content,
        "hirag",
        (chunk) => setHiragContent((prev) => prev + chunk),
        signal
      ).finally(() => setIsStreamingHirag(false));

      await Promise.allSettled([ragPromise, hiragPromise]);

      queryClient.invalidateQueries({
        queryKey: getGetOpenaiConversationQueryKey(conversationId),
      });
      queryClient.invalidateQueries({
        queryKey: getListOpenaiConversationsQueryKey(),
      });
    },
    [isStreaming, queryClient]
  );

  const stop = useCallback(() => {
    abortRef.current?.abort();
    setIsStreamingRag(false);
    setIsStreamingHirag(false);
  }, []);

  return { streamBoth, stop, isStreaming, isStreamingRag, isStreamingHirag, ragContent, hiragContent };
}
