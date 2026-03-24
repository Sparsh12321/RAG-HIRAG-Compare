import { useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { Sidebar } from "@/components/Sidebar";
import { ChatInput } from "@/components/ChatInput";
import { ChatMessage } from "@/components/ChatMessage";
import { useGetOpenaiConversation, useCreateOpenaiConversation } from "@workspace/api-client-react";
import { useChatStream } from "@/hooks/use-chat-stream";
import { Bot, Cpu } from "lucide-react";
import { motion } from "framer-motion";

export default function Chat({ params }: { params?: { id: string } }) {
  const [, setLocation] = useLocation();
  const conversationId = params?.id ? parseInt(params.id) : null;
  
  const { data: conversation, isLoading } = useGetOpenaiConversation(
    conversationId || 0,
    { query: { enabled: !!conversationId } }
  );
  
  const createMutation = useCreateOpenaiConversation();
  const { streamMessage, isStreaming, streamingContent, streamingModel } = useChatStream();
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  // Scroll on new messages or during streaming
  useEffect(() => {
    scrollToBottom();
  }, [conversation?.messages, streamingContent]);

  const handleSend = async (content: string, model: "rag" | "hirag") => {
    let targetId = conversationId;

    if (!targetId) {
      // New conversation
      try {
        const title = content.slice(0, 40) + (content.length > 40 ? "..." : "");
        const newConv = await createMutation.mutateAsync({ data: { title, model } });
        targetId = newConv.id;
        // Navigate shallowly so we don't unmount everything if possible, 
        // but wouter doesn't do shallow out of the box easily. 
        // It's okay, we'll navigate and the stream will start immediately because we call streamMessage
        setLocation(`/c/${targetId}`);
      } catch (e) {
        console.error("Failed to create conversation", e);
        return;
      }
    }

    if (targetId) {
      // Start stream
      streamMessage({ conversationId: targetId, content, model });
    }
  };

  const isCreating = createMutation.isPending;
  const isInputDisabled = isStreaming || isCreating;

  return (
    <div className="flex h-screen w-full bg-background overflow-hidden relative selection:bg-primary/20">
      {/* Background ambient light */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-4xl h-[500px] bg-primary/5 rounded-full blur-[120px] pointer-events-none opacity-50 mix-blend-screen" />
      
      <Sidebar />
      
      <main className="flex-1 flex flex-col min-w-0 relative z-10">
        {/* Header */}
        <header className="h-16 flex items-center justify-between px-6 border-b border-white/5 bg-background/80 backdrop-blur-xl sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <div className="px-3 py-1.5 rounded-full bg-secondary/50 border border-white/5 flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Models Ready</span>
            </div>
          </div>
          <div className="text-right">
             <h2 className="text-sm font-semibold text-foreground">Cognitive Core Sandbox</h2>
             <p className="text-xs text-muted-foreground">Retrieval-Augmented Generation Testbed</p>
          </div>
        </header>

        {/* Chat Area */}
        <div className="flex-1 overflow-y-auto scroll-smooth">
          <div className="max-w-4xl mx-auto w-full px-6 pt-10 pb-32">
            {!conversationId ? (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex flex-col items-center justify-center py-20 text-center"
              >
                <div className="w-24 h-24 mb-8 relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img 
                    src={`${import.meta.env.BASE_URL}images/empty-state-bg.png`}
                    alt="Neural network background"
                    className="absolute inset-0 w-full h-full object-cover rounded-full opacity-20 blur-sm mix-blend-screen"
                  />
                  <div className="absolute inset-0 rounded-full border border-white/10 flex items-center justify-center bg-card/50 backdrop-blur-xl">
                    <Cpu className="w-10 h-10 text-primary" />
                  </div>
                  <div className="absolute -right-2 -bottom-2 w-8 h-8 rounded-full bg-rag/20 border border-rag/30 flex items-center justify-center">
                    <div className="w-2 h-2 rounded-full bg-rag" />
                  </div>
                  <div className="absolute -left-2 -top-2 w-8 h-8 rounded-full bg-hirag/20 border border-hirag/30 flex items-center justify-center">
                    <div className="w-2 h-2 rounded-full bg-hirag" />
                  </div>
                </div>
                <h1 className="text-4xl font-display font-bold text-foreground mb-4">
                  Initialize Evaluation
                </h1>
                <p className="text-lg text-muted-foreground max-w-lg mb-10">
                  Compare the reasoning and retrieval capabilities of Standard RAG against Hierarchical RAG. Select a model below to begin.
                </p>
                <div className="grid grid-cols-2 gap-4 w-full max-w-md">
                  <div className="p-4 rounded-2xl bg-secondary/30 border border-white/5 text-left">
                    <h3 className="font-display font-semibold text-rag mb-1">Standard RAG</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">Direct vector similarity search across document chunks.</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-secondary/30 border border-white/5 text-left">
                    <h3 className="font-display font-semibold text-hirag mb-1">HiRAG</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">Multi-level document understanding with structural awareness.</p>
                  </div>
                </div>
              </motion.div>
            ) : (
              <div className="flex flex-col">
                {conversation?.messages?.map((msg, index) => (
                  <ChatMessage 
                    key={msg.id} 
                    role={msg.role} 
                    content={msg.content} 
                    // To show model badges historically, we'd need it stored per message,
                    // but the schema says conversation has a 'model'. 
                    // Let's assume all AI messages in a conv use that model unless overridden.
                    // For a true comparison, they might switch mid-chat, but the schema has conversation.model.
                    // Let's pass the conversation model to AI messages.
                    model={msg.role === "assistant" ? (conversation.model as "rag" | "hirag") : undefined}
                  />
                ))}
                
                {/* Optimistic streaming message */}
                {isStreaming && streamingContent && (
                   <ChatMessage 
                     role="assistant" 
                     content={streamingContent} 
                     model={streamingModel || (conversation?.model as "rag" | "hirag")}
                     isStreaming
                   />
                )}
                <div ref={messagesEndRef} className="h-4" />
              </div>
            )}
          </div>
        </div>

        {/* Input Area */}
        <div className="absolute bottom-0 left-0 w-full bg-gradient-to-t from-background via-background/95 to-transparent pt-10">
          <ChatInput onSend={handleSend} disabled={isInputDisabled} />
        </div>
      </main>
    </div>
  );
}
