import { useState, useRef, useEffect } from "react";
import TextareaAutosize from "react-textarea-autosize";
import { Send, ChevronDown } from "lucide-react";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";

interface ChatInputProps {
  onSend: (content: string, model: "rag" | "hirag") => void;
  disabled?: boolean;
}

export function ChatInput({ onSend, disabled }: ChatInputProps) {
  const [content, setContent] = useState("");
  const [model, setModel] = useState<"rag" | "hirag">("rag");
  const formRef = useRef<HTMLFormElement>(null);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (content.trim() && !disabled) {
        onSend(content.trim(), model);
        setContent("");
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (content.trim() && !disabled) {
      onSend(content.trim(), model);
      setContent("");
    }
  };

  return (
    <div className="max-w-4xl mx-auto w-full px-4 pb-6 pt-2">
      <div className="glass-panel rounded-[2rem] p-2 pr-3 relative overflow-hidden transition-all duration-300 focus-within:ring-2 focus-within:ring-white/20 focus-within:border-white/20">
        {/* Subtle background glow based on selected model */}
        <div className={cn(
          "absolute -inset-10 opacity-[0.03] blur-3xl transition-colors duration-500 pointer-events-none",
          model === "rag" ? "bg-rag" : "bg-hirag"
        )} />
        
        <form ref={formRef} onSubmit={handleSubmit} className="flex items-end gap-2 relative z-10">
          
          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <Button 
                variant={model === "rag" ? "rag" : "hirag"} 
                className="h-12 w-32 rounded-2xl flex-shrink-0 flex items-center justify-between px-4 font-display font-semibold tracking-wide"
                disabled={disabled}
              >
                <span>{model === "rag" ? "RAG" : "HiRAG"}</span>
                <ChevronDown className="w-4 h-4 opacity-70" />
              </Button>
            </DropdownMenu.Trigger>
            
            <DropdownMenu.Portal>
              <DropdownMenu.Content 
                className="min-w-[140px] bg-card/95 backdrop-blur-xl border border-white/10 rounded-xl p-1 shadow-2xl animate-in fade-in-0 zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=top]:slide-in-from-bottom-2 z-50"
                sideOffset={8}
              >
                <DropdownMenu.Item 
                  className={cn(
                    "flex items-center gap-2 px-3 py-2.5 rounded-lg cursor-pointer outline-none transition-colors",
                    model === "rag" ? "bg-rag/10 text-rag" : "hover:bg-secondary text-foreground"
                  )}
                  onSelect={() => setModel("rag")}
                >
                  <div className="w-2 h-2 rounded-full bg-rag" />
                  <span className="font-medium text-sm">Standard RAG</span>
                </DropdownMenu.Item>
                <DropdownMenu.Item 
                  className={cn(
                    "flex items-center gap-2 px-3 py-2.5 rounded-lg cursor-pointer outline-none transition-colors mt-1",
                    model === "hirag" ? "bg-hirag/10 text-hirag" : "hover:bg-secondary text-foreground"
                  )}
                  onSelect={() => setModel("hirag")}
                >
                  <div className="w-2 h-2 rounded-full bg-hirag" />
                  <span className="font-medium text-sm">Hierarchical RAG</span>
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>

          <TextareaAutosize
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Query the knowledge base..."
            disabled={disabled}
            className="flex-1 max-h-[200px] min-h-[48px] resize-none bg-transparent border-0 focus:ring-0 px-3 py-3 text-base text-foreground placeholder:text-muted-foreground/70 disabled:opacity-50"
            maxRows={8}
          />

          <Button 
            type="submit" 
            size="icon"
            disabled={!content.trim() || disabled}
            className={cn(
              "h-12 w-12 rounded-2xl flex-shrink-0 transition-all duration-300",
              content.trim() && !disabled
                ? "bg-primary text-primary-foreground shadow-lg hover:scale-105" 
                : "bg-secondary text-muted-foreground"
            )}
          >
            <Send className="w-5 h-5 ml-0.5" />
          </Button>
        </form>
      </div>
      <div className="text-center mt-3">
        <p className="text-[11px] text-muted-foreground/60 font-medium">
          Choose a model and ask a question. Shift+Enter for new line.
        </p>
      </div>
    </div>
  );
}
