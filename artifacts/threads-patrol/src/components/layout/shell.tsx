import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { Radar, Inbox, Settings, Activity, Bot, AlertTriangle } from "lucide-react";
import { useGetThreadsStatus, useGetDashboardStats } from "@workspace/api-client-react";

export function Shell({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { data: status } = useGetThreadsStatus();
  const { data: stats } = useGetDashboardStats();
  
  const navItems = [
    { href: "/", icon: Radar, label: "儀表板" },
    { href: "/queue", icon: Inbox, label: "審核佇列", badge: stats?.pendingReview },
    { href: "/settings", icon: Settings, label: "系統設定" },
  ];

  return (
    <div className="min-h-[100dvh] flex flex-col md:flex-row bg-background w-full">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-sidebar text-sidebar-foreground flex flex-col border-r border-sidebar-border shrink-0">
        <div className="p-6 flex items-center gap-3 font-bold text-xl tracking-tight text-white border-b border-sidebar-border">
          <div className="bg-primary text-primary-foreground p-1.5 rounded-lg">
            <Bot size={24} />
          </div>
          <span className="truncate">海巡機器人</span>
        </div>
        
        <nav className="flex-1 py-4 px-3 space-y-1">
          {navItems.map((item) => {
            const isActive = location === item.href;
            return (
              <Link 
                key={item.href} 
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors relative group",
                  isActive 
                    ? "bg-sidebar-accent text-sidebar-accent-foreground" 
                    : "text-sidebar-foreground/80 hover:bg-sidebar-accent/50 hover:text-white"
                )}
              >
                <item.icon size={18} className={cn(isActive ? "text-primary" : "text-sidebar-foreground/60 group-hover:text-sidebar-foreground/80")} />
                {item.label}
                {item.badge ? (
                  <span className="ml-auto bg-primary text-primary-foreground text-xs px-2 py-0.5 rounded-full font-bold">
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>
        
        <div className="p-4 border-t border-sidebar-border">
          <div className={cn(
            "p-3 rounded-lg text-xs font-medium flex items-start gap-2",
            status?.connected 
              ? "bg-green-500/10 text-green-400" 
              : "bg-destructive/10 text-red-400"
          )}>
            <Activity size={16} className="shrink-0 mt-0.5" />
            <div>
              <div className="font-bold mb-1">
                {status?.connected ? "Threads 已連線" : "Threads 未連線"}
              </div>
              <div className="opacity-80">
                {status?.connected 
                  ? `身分: ${status.username || "未知"}` 
                  : "請設定存取權杖以啟用自動發布功能"}
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-h-0 overflow-hidden relative">
        {!status?.connected && location !== "/settings" && (
          <div className="bg-destructive text-destructive-foreground px-4 py-2 text-sm font-medium flex items-center justify-center gap-2">
            <AlertTriangle size={16} />
            <span>Threads 尚未連線，機器人無法發布回覆。請前往</span>
            <Link href="/settings" className="underline font-bold">設定頁面</Link>
            <span>進行設定。</span>
          </div>
        )}
        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="max-w-6xl mx-auto">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
