import { useState } from "react";
import TextareaAutosize from "react-textarea-autosize";
import { Send, Square } from "lucide-react";
import { cn } from "@/lib/utils";

interface ChatInputProps {
  onSend: (content: string) => void;
  onStop?: () => void;
  disabled?: boolean;
  isStreaming?: boolean;
}

export function ChatInput({ onSend, onStop, disabled, isStreaming }: ChatInputProps) {
  const [content, setContent] = useState("");

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (isStreaming) return;
      if (content.trim() && !disabled) {
        onSend(content.trim());
        setContent("");
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isStreaming) {
      onStop?.();
      return;
    }
    if (content.trim() && !disabled) {
      onSend(content.trim());
      setContent("");
    }
  };

  return (
    <div className="w-full px-4 pb-5 pt-2">
      <form
        onSubmit={handleSubmit}
        className="flex items-end gap-3 bg-card/60 border border-white/10 rounded-2xl px-4 py-3 backdrop-blur-xl focus-within:border-white/20 transition-colors"
      >
        <TextareaAutosize
          value={content}
          onChange={(e) => setContent(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask both RAG and HiRAG..."
          disabled={disabled && !isStreaming}
          className="flex-1 max-h-[160px] min-h-[28px] resize-none bg-transparent border-0 focus:ring-0 text-base text-foreground placeholder:text-muted-foreground/60 disabled:opacity-50 outline-none"
          maxRows={6}
        />
        <button
          type="submit"
          disabled={(!isStreaming && (!content.trim() || disabled))}
          className={cn(
            "flex-shrink-0 w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-200",
            isStreaming
              ? "bg-destructive/80 text-white hover:bg-destructive"
              : content.trim() && !disabled
              ? "bg-primary text-primary-foreground hover:opacity-90 hover:scale-105"
              : "bg-secondary/60 text-muted-foreground cursor-not-allowed"
          )}
        >
          {isStreaming ? (
            <Square className="w-4 h-4 fill-current" />
          ) : (
            <Send className="w-4 h-4 ml-0.5" />
          )}
        </button>
      </form>
      <p className="text-center text-[11px] text-muted-foreground/50 mt-2">
        Both models respond simultaneously · Shift+Enter for new line
      </p>
    </div>
  );
}
