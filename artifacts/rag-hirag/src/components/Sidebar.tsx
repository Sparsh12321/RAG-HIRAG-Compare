import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useListOpenaiConversations, useDeleteOpenaiConversation } from "@workspace/api-client-react";
import { Plus, MessageSquare, Trash2, Cpu } from "lucide-react";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { cn, formatDate } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

export function Sidebar() {
  const [location, setLocation] = useLocation();
  const { data: conversations, isLoading } = useListOpenaiConversations();
  const deleteMutation = useDeleteOpenaiConversation();
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const activeId = location.startsWith("/c/") ? parseInt(location.split("/c/")[1]) : null;

  const handleDelete = async (e: React.MouseEvent, id: number) => {
    e.preventDefault();
    e.stopPropagation();
    if (confirm("Are you sure you want to delete this conversation?")) {
      setDeletingId(id);
      try {
        await deleteMutation.mutateAsync({ id });
        if (activeId === id) {
          setLocation("/");
        }
      } finally {
        setDeletingId(null);
      }
    }
  };

  return (
    <div className="w-80 flex-shrink-0 border-r border-white/5 bg-card/30 backdrop-blur-2xl flex flex-col h-screen">
      <div className="p-6">
        <Link href="/">
          <div className="flex items-center gap-3 mb-8 cursor-pointer group">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-rag via-primary to-hirag p-[1px]">
              <div className="h-full w-full rounded-[11px] bg-background flex items-center justify-center group-hover:bg-background/80 transition-colors">
                <Cpu className="w-5 h-5 text-foreground" />
              </div>
            </div>
            <div>
              <h1 className="font-display font-bold text-lg leading-none tracking-tight text-foreground">
                Cognitive Core
              </h1>
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground mt-1 font-medium">
                RAG vs HiRAG
              </p>
            </div>
          </div>
        </Link>
        <Button 
          onClick={() => setLocation("/")}
          className="w-full justify-start gap-2 h-12 shadow-none"
          variant={activeId === null ? "secondary" : "outline"}
        >
          <Plus className="w-4 h-4" />
          New Evaluation
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-6 scroll-smooth">
        <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-4 px-2">
          History
        </h2>
        
        {isLoading ? (
          <div className="space-y-2 px-2">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-16 rounded-xl bg-white/5 animate-pulse" />
            ))}
          </div>
        ) : conversations?.length === 0 ? (
          <div className="text-center px-4 py-8">
            <p className="text-sm text-muted-foreground">No evaluations yet.</p>
          </div>
        ) : (
          <div className="space-y-1">
            <AnimatePresence initial={false}>
              {conversations?.map((conv) => (
                <motion.div
                  key={conv.id}
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <Link href={`/c/${conv.id}`}>
                    <div 
                      className={cn(
                        "group relative flex items-start gap-3 p-3 rounded-xl cursor-pointer transition-all duration-200 border",
                        activeId === conv.id 
                          ? "bg-secondary/80 border-white/10 shadow-sm" 
                          : "border-transparent hover:bg-secondary/40"
                      )}
                    >
                      <MessageSquare className={cn(
                        "w-4 h-4 mt-0.5 flex-shrink-0 transition-colors",
                        activeId === conv.id ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
                      )} />
                      <div className="flex-1 min-w-0 overflow-hidden">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-medium truncate text-foreground/90 group-hover:text-foreground">
                            {conv.title || "Untitled"}
                          </p>
                          <Badge variant={conv.model === "rag" ? "rag" : "hirag"} className="text-[9px] px-1.5 py-0">
                            {conv.model === "rag" ? "RAG" : "HiRAG"}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1 truncate">
                          {formatDate(conv.createdAt)}
                        </p>
                      </div>
                      <button
                        onClick={(e) => handleDelete(e, conv.id)}
                        disabled={deletingId === conv.id}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-2 opacity-0 group-hover:opacity-100 hover:bg-destructive/10 hover:text-destructive rounded-lg transition-all text-muted-foreground"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}
