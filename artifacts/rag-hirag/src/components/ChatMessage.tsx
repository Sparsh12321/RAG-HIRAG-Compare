import { User, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { Markdown } from "./Markdown";
import { Badge } from "./ui/badge";
import { motion } from "framer-motion";

interface ChatMessageProps {
  role: string;
  content: string;
  model?: "rag" | "hirag";
  isStreaming?: boolean;
}

export function ChatMessage({ role, content, model, isStreaming }: ChatMessageProps) {
  const isUser = role === "user";

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "py-8 flex group",
        isUser ? "justify-end" : "justify-start"
      )}
    >
      <div className={cn(
        "flex max-w-[85%] gap-5",
        isUser ? "flex-row-reverse" : "flex-row"
      )}>
        {/* Avatar */}
        <div className="flex-shrink-0 mt-1">
          {isUser ? (
            <div className="w-10 h-10 rounded-2xl bg-secondary border border-white/10 flex items-center justify-center shadow-sm">
              <User className="w-5 h-5 text-foreground/70" />
            </div>
          ) : (
            <div className={cn(
              "w-10 h-10 rounded-2xl border flex items-center justify-center shadow-lg relative overflow-hidden",
              model === "rag" ? "bg-rag/10 border-rag/30" : "bg-hirag/10 border-hirag/30"
            )}>
              <div className={cn(
                "absolute inset-0 opacity-20",
                model === "rag" ? "bg-rag" : "bg-hirag"
              )} />
              <Sparkles className={cn(
                "w-5 h-5 relative z-10",
                model === "rag" ? "text-rag text-glow-rag" : "text-hirag text-glow-hirag"
              )} />
            </div>
          )}
        </div>

        {/* Content */}
        <div className={cn(
          "flex flex-col gap-2 min-w-0",
          isUser ? "items-end" : "items-start"
        )}>
          {!isUser && model && (
            <div className="flex items-center gap-2 px-1">
              <span className="text-xs font-semibold font-display tracking-wide uppercase text-foreground/80">
                Cognitive Core
              </span>
              <Badge variant={model} className="text-[10px] h-5">
                {model === "rag" ? "Standard RAG" : "Hierarchical RAG"}
              </Badge>
            </div>
          )}
          
          <div className={cn(
            "relative",
            isUser ? "bg-secondary/80 border border-white/5 px-5 py-3.5 rounded-2xl rounded-tr-sm text-foreground shadow-sm" : "pt-1"
          )}>
            <Markdown content={content} />
            {isStreaming && (
              <span className={cn(
                "inline-block w-2 h-4 ml-1 animate-pulse align-middle rounded-sm",
                model === "rag" ? "bg-rag" : "bg-hirag"
              )} />
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
