import { useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { Sidebar } from "@/components/Sidebar";
import { ChatInput } from "@/components/ChatInput";
import { Markdown } from "@/components/Markdown";
import { useGetOpenaiConversation, useCreateOpenaiConversation } from "@workspace/api-client-react";
import { useSplitStream } from "@/hooks/use-split-stream";
import { Cpu, Sparkles, User } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

function ModelHeader({ model }: { model: "rag" | "hirag" }) {
  return (
    <div
      className={cn(
        "flex items-center gap-2 px-4 py-3 border-b sticky top-0 z-10 backdrop-blur-xl",
        model === "rag"
          ? "border-rag/20 bg-background/90"
          : "border-hirag/20 bg-background/90"
      )}
    >
      <div
        className={cn(
          "w-7 h-7 rounded-lg border flex items-center justify-center flex-shrink-0",
          model === "rag"
            ? "bg-rag/10 border-rag/30"
            : "bg-hirag/10 border-hirag/30"
        )}
      >
        <Sparkles
          className={cn(
            "w-3.5 h-3.5",
            model === "rag" ? "text-rag" : "text-hirag"
          )}
        />
      </div>
      <div>
        <p className={cn("text-xs font-bold uppercase tracking-wider", model === "rag" ? "text-rag" : "text-hirag")}>
          {model === "rag" ? "Standard RAG" : "HiRAG"}
        </p>
        <p className="text-[10px] text-muted-foreground leading-none mt-0.5">
          {model === "rag"
            ? "Retrieval-Augmented Generation"
            : "Hierarchical RAG"}
        </p>
      </div>
    </div>
  );
}

function StreamingBubble({
  content,
  isStreaming,
  model,
}: {
  content: string;
  isStreaming: boolean;
  model: "rag" | "hirag";
}) {
  if (!content && !isStreaming) return null;
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="px-5 py-4"
    >
      <Markdown content={content} />
      {isStreaming && (
        <span
          className={cn(
            "inline-block w-2 h-4 ml-1 animate-pulse align-middle rounded-sm",
            model === "rag" ? "bg-rag" : "bg-hirag"
          )}
        />
      )}
    </motion.div>
  );
}

type Message = {
  id: number;
  role: string;
  model: string;
  content: string;
  createdAt: string;
};

function groupTurns(msgs: Message[]) {
  const turns: { user: Message; rag?: Message; hirag?: Message }[] = [];
  let i = 0;
  while (i < msgs.length) {
    if (msgs[i].role === "user") {
      const turn: { user: Message; rag?: Message; hirag?: Message } = { user: msgs[i] };
      i++;
      while (i < msgs.length && msgs[i].role === "assistant") {
        if (msgs[i].model === "rag") turn.rag = msgs[i];
        else if (msgs[i].model === "hirag") turn.hirag = msgs[i];
        i++;
      }
      turns.push(turn);
    } else {
      i++;
    }
  }
  return turns;
}

export default function Chat({ params }: { params?: { id: string } }) {
  const [, setLocation] = useLocation();
  const conversationId = params?.id ? parseInt(params.id) : null;

  const { data: conversation, isLoading } = useGetOpenaiConversation(
    conversationId || 0,
    { query: { enabled: !!conversationId } }
  );

  const createMutation = useCreateOpenaiConversation();
  const {
    streamBoth,
    stop,
    isStreaming,
    isStreamingRag,
    isStreamingHirag,
    ragContent,
    hiragContent,
  } = useSplitStream();

  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conversation?.messages, ragContent, hiragContent]);

  const handleSend = async (content: string) => {
    let targetId = conversationId;

    if (!targetId) {
      try {
        const title = content.slice(0, 50) + (content.length > 50 ? "..." : "");
        const newConv = await createMutation.mutateAsync({
          data: { title, model: "rag" },
        });
        targetId = newConv.id;
        setLocation(`/c/${targetId}`);
      } catch {
        return;
      }
    }

    if (targetId) {
      streamBoth({ conversationId: targetId, content });
    }
  };

  const turns = groupTurns((conversation?.messages as Message[]) ?? []);
  const hasHistory = turns.length > 0;

  return (
    <div className="flex h-screen w-full bg-background overflow-hidden">
      <Sidebar />

      <main className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="h-14 flex items-center justify-between px-6 border-b border-white/5 bg-background/80 backdrop-blur-xl flex-shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Both Models Active
            </span>
          </div>
          <div className="text-right">
            <h2 className="text-sm font-semibold text-foreground">RAG vs HiRAG</h2>
            <p className="text-xs text-muted-foreground">Split-screen comparison</p>
          </div>
        </header>

        {/* Split columns + input */}
        <div className="flex-1 flex flex-col min-h-0">
          {/* Columns header - always visible */}
          <div className="flex border-b border-white/5 flex-shrink-0">
            <div className="flex-1 border-r border-white/5">
              <ModelHeader model="rag" />
            </div>
            <div className="flex-1">
              <ModelHeader model="hirag" />
            </div>
          </div>

          {/* Scrollable area */}
          <div className="flex-1 overflow-y-auto min-h-0">
            {!conversationId && !isStreaming ? (
              <div className="flex h-full">
                {/* Empty left */}
                <div className="flex-1 border-r border-white/5 flex items-center justify-center text-center px-8">
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    <div className="w-12 h-12 rounded-2xl bg-rag/10 border border-rag/20 flex items-center justify-center mx-auto mb-4">
                      <Sparkles className="w-6 h-6 text-rag" />
                    </div>
                    <h3 className="font-semibold text-foreground mb-2">Standard RAG</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Direct vector similarity search across document chunks for precise retrieval.
                    </p>
                  </motion.div>
                </div>
                {/* Empty right */}
                <div className="flex-1 flex items-center justify-center text-center px-8">
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                  >
                    <div className="w-12 h-12 rounded-2xl bg-hirag/10 border border-hirag/20 flex items-center justify-center mx-auto mb-4">
                      <Cpu className="w-6 h-6 text-hirag" />
                    </div>
                    <h3 className="font-semibold text-foreground mb-2">HiRAG</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Hierarchical multi-level document understanding with structural awareness.
                    </p>
                  </motion.div>
                </div>
              </div>
            ) : (
              <div className="flex min-h-full">
                {/* RAG column */}
                <div className="flex-1 border-r border-white/5 flex flex-col">
                  <AnimatePresence initial={false}>
                    {turns.map((turn) => (
                      <div key={turn.user.id}>
                        {/* User prompt banner spanning full row — only in RAG column header */}
                        <div className="flex items-start gap-2 px-4 py-3 bg-secondary/20 border-b border-white/5">
                          <div className="w-6 h-6 rounded-lg bg-secondary border border-white/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                            <User className="w-3.5 h-3.5 text-foreground/70" />
                          </div>
                          <p className="text-sm text-foreground/90 leading-relaxed">{turn.user.content}</p>
                        </div>
                        {turn.rag ? (
                          <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="px-5 py-4 border-b border-white/5"
                          >
                            <Markdown content={turn.rag.content} />
                          </motion.div>
                        ) : (
                          <div className="px-5 py-6 border-b border-white/5 text-sm text-muted-foreground/50 italic">
                            No response
                          </div>
                        )}
                      </div>
                    ))}
                  </AnimatePresence>
                  {/* Streaming in RAG */}
                  {isStreaming && ragContent !== undefined && (
                    <>
                      {!hasHistory && (
                        <div className="flex items-start gap-2 px-4 py-3 bg-secondary/20 border-b border-white/5">
                          <div className="w-6 h-6 rounded-lg bg-secondary border border-white/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                            <User className="w-3.5 h-3.5 text-foreground/70" />
                          </div>
                          <p className="text-sm text-foreground/90 leading-relaxed">…</p>
                        </div>
                      )}
                      <StreamingBubble
                        content={ragContent}
                        isStreaming={isStreamingRag}
                        model="rag"
                      />
                    </>
                  )}
                  <div ref={bottomRef} />
                </div>

                {/* HiRAG column */}
                <div className="flex-1 flex flex-col">
                  <AnimatePresence initial={false}>
                    {turns.map((turn) => (
                      <div key={turn.user.id}>
                        {/* User prompt banner — mirrored (show same text, same height) */}
                        <div className="flex items-start gap-2 px-4 py-3 bg-secondary/20 border-b border-white/5">
                          <div className="w-6 h-6 rounded-lg bg-secondary border border-white/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                            <User className="w-3.5 h-3.5 text-foreground/70" />
                          </div>
                          <p className="text-sm text-foreground/90 leading-relaxed">{turn.user.content}</p>
                        </div>
                        {turn.hirag ? (
                          <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="px-5 py-4 border-b border-white/5"
                          >
                            <Markdown content={turn.hirag.content} />
                          </motion.div>
                        ) : (
                          <div className="px-5 py-6 border-b border-white/5 text-sm text-muted-foreground/50 italic">
                            No response
                          </div>
                        )}
                      </div>
                    ))}
                  </AnimatePresence>
                  {/* Streaming in HiRAG */}
                  {isStreaming && hiragContent !== undefined && (
                    <StreamingBubble
                      content={hiragContent}
                      isStreaming={isStreamingHirag}
                      model="hirag"
                    />
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          <div className="flex-shrink-0 border-t border-white/5 bg-background/90 backdrop-blur-xl">
            <ChatInput
              onSend={handleSend}
              onStop={stop}
              disabled={createMutation.isPending}
              isStreaming={isStreaming}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
