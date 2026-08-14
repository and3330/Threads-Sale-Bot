import { useState, useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { 
  useGetSettings, 
  useUpdateSettings, 
  useGetThreadsStatus,
  getGetSettingsQueryKey 
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Save, Plus, X, Settings2, ShieldAlert, Zap, Search } from "lucide-react";

const settingsSchema = z.object({
  keywords: z.array(z.string()).min(1, "至少需要一個關鍵字"),
  persona: z.string().min(5, "人設描述太短"),
  needDescription: z.string().min(5, "目標描述太短"),
  threshold: z.number().min(1).max(5),
  maxPostAgeDays: z.number().min(1).max(30),
  replyCooldownDays: z.number().min(0),
  autoPublish: z.boolean()
});

type SettingsFormValues = z.infer<typeof settingsSchema>;

export default function Settings() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const { data: currentSettings, isLoading } = useGetSettings();
  const { data: status } = useGetThreadsStatus();
  const updateSettings = useUpdateSettings();

  const [keywordInput, setKeywordInput] = useState("");

  const form = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      keywords: [],
      persona: "",
      needDescription: "",
      threshold: 3,
      maxPostAgeDays: 7,
      replyCooldownDays: 3,
      autoPublish: false
    }
  });

  useEffect(() => {
    if (currentSettings) {
      form.reset({
        keywords: currentSettings.keywords || [],
        persona: currentSettings.persona || "",
        needDescription: currentSettings.needDescription || "",
        threshold: currentSettings.threshold || 3,
        maxPostAgeDays: currentSettings.maxPostAgeDays || 7,
        replyCooldownDays: currentSettings.replyCooldownDays || 3,
        autoPublish: currentSettings.autoPublish || false
      });
    }
  }, [currentSettings, form]);

  const addKeyword = () => {
    const trimmed = keywordInput.trim();
    if (trimmed) {
      const current = form.getValues("keywords");
      if (!current.includes(trimmed)) {
        form.setValue("keywords", [...current, trimmed], { shouldValidate: true });
      }
      setKeywordInput("");
    }
  };

  const removeKeyword = (kw: string) => {
    const current = form.getValues("keywords");
    form.setValue("keywords", current.filter(k => k !== kw), { shouldValidate: true });
  };

  const onSubmit = (data: SettingsFormValues) => {
    updateSettings.mutate({ data }, {
      onSuccess: () => {
        toast({ title: "設定已儲存", description: "機器人將依據新設定執行任務。" });
        queryClient.invalidateQueries({ queryKey: getGetSettingsQueryKey() });
      },
      onError: (err) => {
        toast({ title: "儲存失敗", description: err.message, variant: "destructive" });
      }
    });
  };

  if (isLoading) {
    return <div className="p-8 text-center text-muted-foreground">載入設定中...</div>;
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-4xl">
      <div>
        <h1 className="text-3xl font-black tracking-tight">系統設定</h1>
        <p className="text-muted-foreground mt-1 font-medium">調整海巡機器人的巡邏目標與講話風格</p>
      </div>

      <Card className="border-secondary/20">
        <CardHeader className="bg-secondary/5 pb-4">
          <CardTitle className="flex items-center gap-2">
            <Zap className="text-secondary" size={20} />
            Threads 狀態
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-bold flex items-center gap-2">
                連線狀態: 
                {status?.connected ? (
                  <Badge variant="success">已連線</Badge>
                ) : (
                  <Badge variant="destructive">未連線</Badge>
                )}
              </div>
              <p className="text-sm text-muted-foreground mt-1">
                {status?.connected 
                  ? `目前以 @${status.username} 身分運作中。`
                  : "後端尚未設定 Threads 存取權杖，只能產生草稿無法實際發布。"}
              </p>
            </div>
            {!status?.connected && (
              <Button variant="outline" className="shrink-0" onClick={() => window.open('https://developers.facebook.com/docs/threads', '_blank')}>
                取得權杖指南
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="text-primary" size={20} />
              雷達目標 (Keywords)
            </CardTitle>
            <CardDescription>機器人會在 Threads 上搜尋這些字詞</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input 
                value={keywordInput}
                onChange={(e) => setKeywordInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addKeyword();
                  }
                }}
                placeholder="輸入關鍵字並按 Enter 新增..."
                className="max-w-md"
              />
              <Button type="button" onClick={addKeyword} variant="secondary">
                <Plus size={16} className="mr-1" /> 新增
              </Button>
            </div>
            
            <div className="flex flex-wrap gap-2 min-h-[40px] p-3 border rounded-md bg-muted/30">
              {form.watch("keywords").map(kw => (
                <Badge key={kw} variant="default" className="text-sm py-1 pl-3 pr-1 gap-1">
                  {kw}
                  <button 
                    type="button" 
                    onClick={() => removeKeyword(kw)}
                    className="hover:bg-primary-foreground/20 rounded-full p-0.5 transition-colors"
                  >
                    <X size={14} />
                  </button>
                </Badge>
              ))}
              {form.watch("keywords").length === 0 && (
                <span className="text-sm text-muted-foreground self-center ml-2">尚未設定關鍵字</span>
              )}
            </div>
            {form.formState.errors.keywords && (
              <p className="text-sm text-destructive font-medium">{form.formState.errors.keywords.message}</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings2 className="text-primary" size={20} />
              AI 判定與人設
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label className="text-base font-bold">什麼樣的貼文值得回覆？ (Need Description)</Label>
              <p className="text-sm text-muted-foreground">指導 AI 判斷該篇貼文是否具備回覆價值。例如：「尋找正在猶豫買咖啡豆的人，不要回覆只是在抱怨天氣的人。」</p>
              <Textarea 
                {...form.register("needDescription")}
                className="min-h-[100px]"
                placeholder="描述目標受眾的特徵..."
              />
              {form.formState.errors.needDescription && (
                <p className="text-sm text-destructive">{form.formState.errors.needDescription.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label className="text-base font-bold">回覆風格與人設 (Persona)</Label>
              <p className="text-sm text-muted-foreground">設定機器人講話的語氣。例如：「你是一個熱情、幽默的咖啡店店長，喜歡用輕鬆的口吻推薦自家的淺焙咖啡，結尾總會帶一句玩笑話。」</p>
              <Textarea 
                {...form.register("persona")}
                className="min-h-[120px]"
                placeholder="設定語氣、禁忌與風格..."
              />
              {form.formState.errors.persona && (
                <p className="text-sm text-destructive">{form.formState.errors.persona.message}</p>
              )}
            </div>

            <div className="space-y-4 pt-4 border-t">
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <Label className="text-base font-bold">最低出擊分數 (Threshold)</Label>
                  <span className="font-bold text-primary text-lg">{form.watch("threshold")} 分</span>
                </div>
                <p className="text-sm text-muted-foreground">AI 評分 1-5 分，高於此分數才會擬定草稿。</p>
                <Controller
                  control={form.control}
                  name="threshold"
                  render={({ field: { value, onChange } }) => (
                    <Slider 
                      min={1} max={5} step={1} 
                      value={[value]} 
                      onValueChange={([val]) => onChange(val)}
                      className="py-4"
                    />
                  )}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldAlert className="text-primary" size={20} />
              進階安全控制
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label className="font-bold">最舊貼文限制 (Days)</Label>
                <Input 
                  type="number" 
                  {...form.register("maxPostAgeDays", { valueAsNumber: true })}
                />
                <p className="text-xs text-muted-foreground">只尋找此天數內的貼文</p>
              </div>
              <div className="space-y-2">
                <Label className="font-bold">作者冷卻期 (Days)</Label>
                <Input 
                  type="number" 
                  {...form.register("replyCooldownDays", { valueAsNumber: true })}
                />
                <p className="text-xs text-muted-foreground">幾天內不重複回覆同一位作者</p>
              </div>
            </div>

            <div className="flex items-center justify-between p-4 border-2 border-destructive/20 rounded-lg bg-destructive/5 mt-6">
              <div className="space-y-0.5">
                <Label className="text-base font-bold text-destructive">全自動發布 (危險)</Label>
                <p className="text-sm text-destructive/80 font-medium">跳過人工審核，草稿產出後直接發布至 Threads。</p>
              </div>
              <Controller
                control={form.control}
                name="autoPublish"
                render={({ field: { value, onChange } }) => (
                  <Switch 
                    checked={value} 
                    onCheckedChange={onChange}
                    className="data-[state=checked]:bg-destructive" 
                  />
                )}
              />
            </div>
          </CardContent>
          <CardFooter className="bg-muted/50 p-6 flex justify-end">
            <Button type="submit" size="lg" disabled={updateSettings.isPending} className="w-full sm:w-auto">
              {updateSettings.isPending ? "儲存中..." : (
                <>
                  <Save size={18} className="mr-2" />
                  儲存所有設定
                </>
              )}
            </Button>
          </CardFooter>
        </Card>
      </form>
    </div>
  );
}
