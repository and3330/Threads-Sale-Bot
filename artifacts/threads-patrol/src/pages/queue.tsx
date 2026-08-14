import { useState, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { 
  useListPosts, 
  useUpdateDraft, 
  useRegenerateDraft, 
  useApprovePost, 
  useRejectPost,
  getListPostsQueryKey,
  getGetDashboardStatsQueryKey,
  CandidatePost
} from "@workspace/api-client-react";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { formatDate } from "@/lib/utils";
import { ExternalLink, Bot, Check, X, RefreshCw, User, Star, Search, Filter } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Queue() {
  const [statusFilter, setStatusFilter] = useState<CandidatePost["status"]>("drafted");
  const { data: posts, isLoading } = useListPosts({ status: statusFilter, limit: 50 });
  
  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight">審核佇列</h1>
          <p className="text-muted-foreground mt-1 font-medium">檢視並批准機器人擬定的回覆草稿</p>
        </div>
        
        <div className="flex items-center gap-2 bg-muted p-1 rounded-lg">
          {(["drafted", "approved", "published", "rejected"] as const).map(s => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 text-sm font-bold rounded-md transition-all ${
                statusFilter === s 
                  ? "bg-background shadow-sm text-foreground" 
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {s === "drafted" ? "待審核" : 
               s === "approved" ? "已批准" : 
               s === "published" ? "已發布" : "已退回"}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="flex h-64 items-center justify-center">
          <RefreshCw className="animate-spin text-muted-foreground" />
        </div>
      ) : posts && posts.length > 0 ? (
        <div className="space-y-6">
          {posts.map(post => (
            <ReviewCard key={post.id} post={post} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center p-12 text-center border-2 border-dashed rounded-xl bg-muted/20">
          <div className="bg-muted p-4 rounded-full mb-4">
            <Search className="w-8 h-8 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-bold">沒有符合條件的貼文</h3>
          <p className="text-muted-foreground mt-1">目前沒有需要審核的草稿，您可以先去發動巡邏。</p>
        </div>
      )}
    </div>
  );
}

function ReviewCard({ post }: { post: CandidatePost }) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const [draft, setDraft] = useState(post.draftText || "");
  const [isEditing, setIsEditing] = useState(false);
  
  const updateDraft = useUpdateDraft();
  const regenerateDraft = useRegenerateDraft();
  const approvePost = useApprovePost();
  const rejectPost = useRejectPost();

  const isPending = updateDraft.isPending || regenerateDraft.isPending || approvePost.isPending || rejectPost.isPending;
  
  const invalidateQueries = () => {
    queryClient.invalidateQueries({ queryKey: getListPostsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
  };

  const handleSaveDraft = () => {
    updateDraft.mutate({ id: post.id, data: { draftText: draft } }, {
      onSuccess: () => {
        setIsEditing(false);
        toast({ title: "草稿已更新", description: "回覆內容已儲存。" });
        invalidateQueries();
      }
    });
  };

  const handleRegenerate = () => {
    regenerateDraft.mutate({ id: post.id }, {
      onSuccess: (updatedPost) => {
        setDraft(updatedPost.draftText || "");
        toast({ title: "已重新生成", description: "AI 已產出新的回覆草稿。" });
        invalidateQueries();
      }
    });
  };

  const handleApprove = () => {
    // If they were editing and hit approve, update first then approve
    if (isEditing && draft !== post.draftText) {
      updateDraft.mutate({ id: post.id, data: { draftText: draft } }, {
        onSuccess: () => executeApprove()
      });
    } else {
      executeApprove();
    }
  };

  const executeApprove = () => {
    approvePost.mutate({ id: post.id }, {
      onSuccess: () => {
        toast({ title: "已批准發布", description: "回覆已成功送出至 Threads！", variant: "default" });
        invalidateQueries();
      },
      onError: (err) => {
        toast({ title: "發布失敗", description: err.data?.error || "請檢查 Threads 連線狀態", variant: "destructive" });
      }
    });
  };

  const handleReject = () => {
    rejectPost.mutate({ id: post.id }, {
      onSuccess: () => {
        toast({ title: "已退回", description: "此貼文已被標記為不回覆。" });
        invalidateQueries();
      }
    });
  };

  const getScoreColor = (score: number) => {
    if (score >= 4) return "text-green-500 bg-green-500/10 border-green-500/20";
    if (score >= 3) return "text-amber-500 bg-amber-500/10 border-amber-500/20";
    return "text-red-500 bg-red-500/10 border-red-500/20";
  };

  return (
    <Card className="overflow-hidden border-2 transition-shadow hover:shadow-md">
      <div className="flex flex-col md:flex-row">
        {/* Original Post Side */}
        <div className="p-5 md:w-1/2 bg-muted/20 border-b md:border-b-0 md:border-r space-y-4">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-2 text-sm font-bold text-foreground">
              <div className="w-8 h-8 rounded-full bg-secondary/10 flex items-center justify-center text-secondary">
                <User size={16} />
              </div>
              <div>
                <div>@{post.username}</div>
                <div className="text-xs text-muted-foreground font-normal">{formatDate(post.postedAt)}</div>
              </div>
            </div>
            {post.permalink && (
              <a href={post.permalink} target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-primary transition-colors">
                <ExternalLink size={16} />
              </a>
            )}
          </div>
          
          <div className="text-sm leading-relaxed whitespace-pre-wrap font-medium">
            {post.text}
          </div>

          <div className="pt-4 border-t flex flex-wrap gap-2 items-center text-xs">
            <Badge variant="outline" className="bg-background">關鍵字: {post.keyword}</Badge>
            {post.score && (
              <Badge variant="outline" className={`font-bold flex items-center gap-1 ${getScoreColor(post.score)}`}>
                <Star size={12} fill="currentColor" />
                評分: {post.score}/5
              </Badge>
            )}
          </div>
          
          {post.judgeReason && (
            <div className="text-xs text-muted-foreground bg-background p-3 rounded border">
              <span className="font-bold text-foreground block mb-1">AI 判定理由：</span>
              {post.judgeReason}
            </div>
          )}
        </div>

        {/* Draft Reply Side */}
        <div className="p-5 md:w-1/2 flex flex-col">
          <div className="flex items-center gap-2 mb-4 font-bold text-primary">
            <Bot size={20} />
            機器人回覆草稿
            <Badge variant="secondary" className="ml-auto text-xs">{post.status}</Badge>
          </div>

          <div className="flex-1 flex flex-col">
            {post.status === "drafted" ? (
              <div className="flex-1 flex flex-col gap-2">
                <Textarea 
                  value={draft}
                  onChange={(e) => {
                    setDraft(e.target.value);
                    setIsEditing(true);
                  }}
                  className="flex-1 min-h-[120px] resize-none text-base bg-primary/5 border-primary/20 focus-visible:border-primary font-medium"
                  placeholder="編輯回覆內容..."
                  disabled={isPending}
                />
                
                <div className="flex gap-2 justify-end mt-2">
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={handleRegenerate}
                    disabled={isPending}
                  >
                    <RefreshCw size={14} className={`mr-1 ${regenerateDraft.isPending ? 'animate-spin' : ''}`} />
                    重新生成
                  </Button>
                  {isEditing && (
                    <Button 
                      variant="secondary" 
                      size="sm"
                      onClick={handleSaveDraft}
                      disabled={isPending || !draft.trim()}
                    >
                      儲存修改
                    </Button>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex-1 bg-muted/50 p-4 rounded-md text-sm whitespace-pre-wrap font-medium">
                {post.draftText}
              </div>
            )}
          </div>

          {post.status === "drafted" && (
            <div className="mt-6 pt-4 border-t flex gap-3">
              <Button 
                variant="destructive" 
                className="flex-1 bg-red-500 hover:bg-red-600"
                onClick={handleReject}
                disabled={isPending}
              >
                <X size={18} className="mr-1.5" />
                退回不回覆
              </Button>
              <Button 
                variant="default" 
                className="flex-1 bg-primary hover:bg-primary/90 text-white"
                onClick={handleApprove}
                disabled={isPending || !draft.trim()}
              >
                <Check size={18} className="mr-1.5" />
                批准並發布
              </Button>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
