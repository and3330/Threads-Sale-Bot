import { useState, useRef, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { 
  useGetDashboardStats, 
  useListPatrolRuns, 
  useGetRecentActivity,
  useRunPatrol,
  useGetThreadsStatus,
  getGetDashboardStatsQueryKey,
  getListPatrolRunsQueryKey,
  getGetRecentActivityQueryKey,
  PatrolRun
} from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import { Radar, Target, CheckCircle2, MessageSquare, AlertCircle, RefreshCw, Zap, TrendingUp, ActivitySquare } from "lucide-react";
import { Link } from "wouter";

export default function Dashboard() {
  const queryClient = useQueryClient();
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats();
  const { data: runs, isLoading: runsLoading } = useListPatrolRuns({ limit: 5 });
  const { data: activity } = useGetRecentActivity({ limit: 10 });
  const { data: status } = useGetThreadsStatus();
  
  const runPatrol = useRunPatrol();
  const [isPatrolling, setIsPatrolling] = useState(false);
  const [patrolStatus, setPatrolStatus] = useState("");
  
  const handleRunPatrol = () => {
    setIsPatrolling(true);
    setPatrolStatus("啟動探測雷達中...");
    
    // Simulate steps for UI feel
    setTimeout(() => setPatrolStatus("搜尋關鍵字貼文..."), 1500);
    setTimeout(() => setPatrolStatus("AI 語意分析與評分..."), 3500);
    setTimeout(() => setPatrolStatus("擬定幽默回覆..."), 6000);
    
    runPatrol.mutate(undefined, {
      onSuccess: () => {
        setPatrolStatus("巡邏完成！");
        queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListPatrolRunsQueryKey({ limit: 5 }) });
        queryClient.invalidateQueries({ queryKey: getGetRecentActivityQueryKey({ limit: 10 }) });
        setTimeout(() => setIsPatrolling(false), 2000);
      },
      onError: () => {
        setPatrolStatus("巡邏遭遇亂流，請稍後再試。");
        setTimeout(() => setIsPatrolling(false), 3000);
      }
    });
  };

  if (statsLoading) {
    return <div className="flex h-64 items-center justify-center"><RefreshCw className="animate-spin text-muted-foreground" /></div>;
  }

  const hasKeywords = stats?.keywordBreakdown && stats.keywordBreakdown.length > 0;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight flex items-center gap-3">
            指揮中心 
            {isPatrolling && <Badge variant="secondary" className="animate-pulse bg-primary/20 text-primary">巡邏進行中</Badge>}
          </h1>
          <p className="text-muted-foreground mt-1 font-medium">檢視巡邏戰果與機器人狀態</p>
        </div>
        
        <Button 
          size="lg" 
          onClick={handleRunPatrol} 
          disabled={isPatrolling || !hasKeywords}
          className="gap-2 relative overflow-hidden group w-full md:w-auto"
        >
          {isPatrolling ? (
            <>
              <Radar className="animate-spin" />
              <span>{patrolStatus}</span>
            </>
          ) : (
            <>
              <Zap className="group-hover:scale-110 transition-transform" />
              <span>立即發動巡邏</span>
            </>
          )}
        </Button>
      </div>

      {!hasKeywords && (
        <Card className="bg-primary/5 border-primary/20 shadow-none">
          <CardContent className="flex flex-col items-center justify-center p-8 text-center space-y-4">
            <div className="bg-primary/10 p-4 rounded-full">
              <Target className="w-8 h-8 text-primary" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-primary">還沒有設定巡邏目標</h3>
              <p className="text-muted-foreground mt-1">請先前往設定頁面新增關鍵字，機器人才知道要找什麼。</p>
            </div>
            <Link href="/settings">
              <Button variant="outline" className="border-primary text-primary hover:bg-primary hover:text-white">
                前往設定
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          title="待審核草稿" 
          value={stats?.pendingReview || 0} 
          icon={Inbox} 
          trend="需要您的過目"
          highlight={stats?.pendingReview ? stats.pendingReview > 0 : false}
          action={stats?.pendingReview && stats.pendingReview > 0 ? <Link href="/queue" className="text-xs font-bold text-primary hover:underline">前往審核 &rarr;</Link> : null}
        />
        <StatCard title="已發布回覆" value={stats?.publishedTotal || 0} icon={CheckCircle2} trend="成功出擊" />
        <StatCard title="潛在目標總數" value={stats?.candidatesTotal || 0} icon={Target} trend="雷達掃描結果" />
        <StatCard title="已退回草稿" value={stats?.rejectedTotal || 0} icon={AlertCircle} trend="AI 需要再訓練" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ActivitySquare className="text-primary" size={20} />
                近期巡邏紀錄
              </CardTitle>
              <CardDescription>機器人最近的出勤報告</CardDescription>
            </CardHeader>
            <CardContent>
              {runsLoading ? (
                <div className="flex justify-center p-4"><RefreshCw className="animate-spin text-muted-foreground" /></div>
              ) : runs && runs.length > 0 ? (
                <div className="space-y-4">
                  {runs.map(run => (
                    <div key={run.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-lg border bg-muted/30 gap-4">
                      <div>
                        <div className="font-bold flex items-center gap-2">
                          {formatDate(run.startedAt)}
                          <RunStatusBadge status={run.status} />
                        </div>
                        <div className="text-sm text-muted-foreground mt-1 flex flex-wrap gap-x-3 gap-y-1">
                          <span>搜尋: {run.keywords.join(', ')}</span>
                          <span className="hidden sm:inline text-border">•</span>
                          <span>尋獲 {run.found} 篇</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-center px-3 py-1 bg-background rounded border shadow-sm">
                          <div className="text-xs text-muted-foreground font-medium">高分擷取</div>
                          <div className="font-bold text-primary">{run.drafted}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center p-8 text-muted-foreground">尚未有巡邏紀錄</div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="text-secondary" size={20} />
                關鍵字戰報
              </CardTitle>
            </CardHeader>
            <CardContent>
              {stats?.keywordBreakdown && stats.keywordBreakdown.length > 0 ? (
                <div className="space-y-4">
                  {stats.keywordBreakdown.map(kw => (
                    <div key={kw.keyword} className="flex items-center justify-between">
                      <span className="font-medium">{kw.keyword}</span>
                      <Badge variant="outline" className="font-bold">{kw.count} 篇</Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-4 text-muted-foreground text-sm">尚無數據</div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <MessageSquare className="text-muted-foreground" size={16} />
                系統動態
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {activity?.map(act => (
                  <div key={act.id} className="text-sm border-l-2 border-primary/30 pl-3 py-1">
                    <div className="text-muted-foreground text-xs mb-0.5">{formatDate(act.createdAt)}</div>
                    <div className="font-medium text-foreground">{act.message}</div>
                  </div>
                ))}
                {!activity?.length && <div className="text-sm text-muted-foreground">尚無動態</div>}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, trend, highlight, action }: any) {
  return (
    <Card className={`overflow-hidden ${highlight ? 'border-primary shadow-sm' : ''}`}>
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-medium text-muted-foreground">{title}</h3>
          <div className={`p-2 rounded-lg ${highlight ? 'bg-primary/10 text-primary' : 'bg-secondary/10 text-secondary'}`}>
            <Icon size={20} />
          </div>
        </div>
        <div className="flex items-end justify-between">
          <div>
            <div className={`text-4xl font-black ${highlight ? 'text-primary' : ''}`}>{value}</div>
            <p className="text-xs text-muted-foreground mt-1 font-medium">{trend}</p>
          </div>
          {action && <div>{action}</div>}
        </div>
      </CardContent>
    </Card>
  )
}

function RunStatusBadge({ status }: { status: PatrolRun['status'] }) {
  switch (status) {
    case 'running': return <Badge className="bg-blue-500 animate-pulse">進行中</Badge>;
    case 'completed': return <Badge variant="success">完成</Badge>;
    case 'failed': return <Badge variant="destructive">失敗</Badge>;
    default: return <Badge variant="outline">{status}</Badge>;
  }
}

// Stub for Inbox icon if not imported
function Inbox(props: any) {
  return <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"></polyline><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"></path></svg>;
}
