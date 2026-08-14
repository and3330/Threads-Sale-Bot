import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { AlertCircle } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] text-center space-y-6 animate-in fade-in duration-500">
      <div className="p-4 bg-muted rounded-full">
        <AlertCircle size={48} className="text-muted-foreground" />
      </div>
      <div>
        <h1 className="text-4xl font-black">404</h1>
        <p className="text-xl text-muted-foreground mt-2 font-medium">迷航中：找不到此頁面</p>
      </div>
      <Link href="/">
        <Button size="lg">返回指揮中心</Button>
      </Link>
    </div>
  );
}
