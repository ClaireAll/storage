import type { Metadata } from "next";
import { Button } from "@/components/ui/button";
import { createClient } from "@/utils/supabase/server";
import { CodexLogDashboard } from "./codex-log-dashboard";
import {
  addDays,
  buildUsageDays,
  DAY_COUNT,
  getShanghaiToday,
  getWindowEnd,
  parseDate,
  type CodexReportRow,
  type CodexSessionRow,
} from "./codex-log-model";

type DatabaseClient = Awaited<ReturnType<typeof createClient>>;

export const metadata: Metadata = { title: "Codex 日报" };

async function readSessionRows(supabase: DatabaseClient, userId: string, start: string, end: string) {
  const pageSize = 500;
  const rows: CodexSessionRow[] = [];
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase.from("codex_log")
      .select("r_id,codex_thread_id,date,created_at,category,thread_title,token_count")
      .eq("id", userId).gte("date", start).lte("date", end).order("date").order("r_id")
      .range(offset, offset + pageSize - 1).overrideTypes<CodexSessionRow[], { merge: false }>();
    if (error) throw error;
    rows.push(...data);
    if (data.length < pageSize) return rows;
  }
}

async function loadPublicCodexUsage(supabase: DatabaseClient, requestedDate?: string, configuredOwner?: string) {
  let userId = configuredOwner?.trim();
  if (!userId) {
    const { data, error } = await supabase.from("users").select("id").limit(2)
      .overrideTypes<{ id: string }[], { merge: false }>();
    if (error) throw error;
    if (data.length !== 1 || !data[0].id) throw new Error("无法确认日报所属用户，请配置 CODEX_DAILY_USER_ID");
    userId = data[0].id;
  }

  const today = getShanghaiToday();
  const [latestSession, latestReport] = await Promise.all([
    supabase.from("codex_log").select("date").eq("id", userId).lte("date", today)
      .order("date", { ascending: false }).limit(1).maybeSingle().overrideTypes<{ date: string }>(),
    supabase.from("codex_daily_report").select("date").eq("id", userId).not("token_calculated_at", "is", null)
      .not("desktop_token_total", "is", null).lte("date", today).order("date", { ascending: false }).limit(1)
      .maybeSingle().overrideTypes<{ date: string }>(),
  ]);
  if (latestSession.error || latestReport.error) throw latestSession.error ?? latestReport.error;

  const lastDate = [latestSession.data?.date, latestReport.data?.date]
    .filter((d): d is string => d !== undefined).sort().at(-1) ?? today;
  const targetDate = requestedDate && requestedDate <= today ? requestedDate : lastDate;
  const end = getWindowEnd(lastDate, targetDate);
  const start = addDays(end, 1 - DAY_COUNT);
  const [sessions, reports] = await Promise.all([
    readSessionRows(supabase, userId, start, end),
    supabase.from("codex_daily_report").select("date,desktop_token_total,token_calculated_at").eq("id", userId)
      .gte("date", start).lte("date", end).overrideTypes<CodexReportRow[], { merge: false }>(),
  ]);
  if (reports.error) throw reports.error;

  const days = buildUsageDays(end, sessions, reports.data);
  const selectedDate = days.findLast(day => day.date <= targetDate)?.date ?? days[0]?.date ?? null;
  return { days, selectedDate, today, windowStart: start, windowEnd: end };
}

export default async function CodexLogPage({ searchParams }: {
  searchParams: Promise<{ date?: string | string[] }>;
}) {
  const date = parseDate((await searchParams).date);
  const href = date ? `/codex-log?date=${date}` : "/codex-log";
  const data = await createClient()
    .then(supabase => loadPublicCodexUsage(supabase, date, process.env.CODEX_DAILY_USER_ID))
    .catch(() => null);
  if (!data) {
    return (
      <main className="mx-auto max-w-290 space-y-4 px-5 py-8">
        <h1 className="text-xl font-semibold">Codex 日报</h1>
        <p role="alert" className="text-sm text-muted-foreground">暂时无法读取 Token 用量，请稍后重试。</p>
        <Button asChild variant="outline"><a href={href}>重新加载</a></Button>
      </main>
    );
  }

  return <CodexLogDashboard {...data} />;
}
