import { useState, useCallback, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getListOpenaiMessagesQueryKey, getGetOpenaiConversationQueryKey, getListOpenaiConversationsQueryKey } from "@workspace/api-client-react";

interface StreamMessageParams {
  conversationId: number;
  content: string;
  model: "rag" | "hirag";
}

export function useChatStream() {
  const queryClient = useQueryClient();
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  const [streamingModel, setStreamingModel] = useState<"rag" | "hirag" | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const streamMessage = useCallback(async ({ conversationId, content, model }: StreamMessageParams) => {
    if (isStreaming) return;

    setIsStreaming(true);
    setStreamingContent("");
    setStreamingModel(model);
    
    abortControllerRef.current = new AbortController();

    try {
      const response = await fetch(`/api/openai/conversations/${conversationId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, model }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        throw new Error("Failed to send message");
      }

      if (!response.body) {
        throw new Error("No response body");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        
        if (done) {
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split("\n\n");
        buffer = parts.pop() || ""; // Keep incomplete part in buffer

        for (const part of parts) {
          if (part.startsWith("data: ")) {
            const jsonStr = part.slice(6).trim();
            if (!jsonStr || jsonStr === "[DONE]") continue;

            try {
              const data = JSON.parse(jsonStr);
              if (data.done) {
                // End of stream signaled by backend
                break;
              } else if (data.content) {
                setStreamingContent((prev) => prev + data.content);
              }
            } catch (e) {
              console.error("Failed to parse SSE chunk", e, jsonStr);
            }
          }
        }
      }
    } catch (error: any) {
      if (error.name !== "AbortError") {
        console.error("Streaming error:", error);
      }
    } finally {
      setIsStreaming(false);
      setStreamingModel(null);
      // Invalidate queries to fetch the fully persisted messages
      queryClient.invalidateQueries({ queryKey: getListOpenaiMessagesQueryKey(conversationId) });
      queryClient.invalidateQueries({ queryKey: getGetOpenaiConversationQueryKey(conversationId) });
      queryClient.invalidateQueries({ queryKey: getListOpenaiConversationsQueryKey() });
    }
  }, [isStreaming, queryClient]);

  const stopStreaming = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setIsStreaming(false);
      setStreamingModel(null);
    }
  }, []);

  return {
    streamMessage,
    stopStreaming,
    isStreaming,
    streamingContent,
    streamingModel
  };
}
