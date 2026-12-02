"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight, Moon, Pause, Play, RotateCcw, Sun } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useEffectEvent, useMemo, useState, useTransition, type CSSProperties } from "react";
import { SessionTimeChart, TaskRaceChart, TokenTrend } from "./codex-log-charts";
import {
  addDays,
  electricPalette,
  formatSessionMinute,
  parseDate,
  rankTasks,
  tokenNumber,
  type ThemeMode,
  type UsageDay,
  type UsagePalette,
  type UsageSession,
  type UsageTask,
} from "./codex-log-model";

type Selection = { date: string; kind: "task" | "session"; id: string };

const dateLabel = new Intl.DateTimeFormat("zh-CN", { timeZone: "UTC", month: "long", day: "numeric" });
const control = "min-h-9 border border-(--log-grid) bg-(--log-surface) text-(--log-ink) hover:bg-(--log-selected) hover:text-(--log-ink)";
const themeButtons = [["light", "浅色", Sun], ["dark", "深色", Moon]] as const;
const shortDate = (date: string) => dateLabel.format(new Date(`${date}T00:00:00Z`));

export function CodexLogDashboard({ days, selectedDate, today, windowStart, windowEnd }: {
  days: UsageDay[];
  selectedDate: string | null;
  today: string;
  windowStart: string;
  windowEnd: string;
}) {
  const router = useRouter();
  const [theme, setTheme] = useState<ThemeMode>("light");
  const [dateOverride, setDateOverride] = useState<{ base: string | null; date: string } | null>(null);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [replay, setReplay] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [pending, startTransition] = useTransition();

  const palette = electricPalette[theme];
  const overrideIndex = dateOverride?.base === selectedDate ? days.findIndex(d => d.date === dateOverride.date) : -1;
  const dayIndex = overrideIndex >= 0 ? overrideIndex : days.findIndex(d => d.date === selectedDate);
  const day = days[dayIndex];
  const previousDay = days[dayIndex - 1];
  const nextDay = days[dayIndex + 1];
  const delta = day && previousDay?.date === addDays(day.date, -1) ? (day.tokenTotal / previousDay.tokenTotal - 1) * 100 : null;
  const average = days.length ? days.reduce((total, entry) => total + entry.tokenTotal, 0) / days.length : 0;
  const peak = days.reduce<UsageDay | undefined>((highest, entry) => !highest || entry.tokenTotal > highest.tokenTotal ? entry : highest, undefined);

  const rankings = useMemo(() => days.map(entry => rankTasks(entry.sessions)), [days]);
  const taskColors = useMemo(() => {
    const ids = new Set(rankings.flatMap(tasks => tasks.map(task => task.threadId)));
    const colors = palette.taskBars;
    return new Map([...ids].sort().map((id, index) => [id, colors[index % colors.length]]));
  }, [palette, rankings]);

  const hasRankings = rankings.some(tasks => tasks.length > 0);
  const tasks = rankings[dayIndex] ?? [];
  const activeSelection = selection?.date === day?.date ? selection : null;
  const linkedSessions = useMemo(() => {
    if (!day || !activeSelection) return [];
    return day.sessions.filter(session =>
      activeSelection.kind === "task" ? session.threadId === activeSelection.id : session.id === activeSelection.id,
    );
  }, [activeSelection, day]);

  const activeThread = linkedSessions[0]?.threadId;
  const activeTask = tasks.find(task => task.threadId === activeThread);
  const getTaskColor = useCallback(
    (threadId: string) => threadId === activeThread ? palette.signal : taskColors.get(threadId)!,
    [activeThread, palette, taskColors],
  );

  const advancePlayback = useEffectEvent(() => {
    const next = days[dayIndex + 1];
    if (next) showDay(next.date);
    if (dayIndex >= days.length - 2) setPlaying(false);
  });

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => advancePlayback(), 1350);
    return () => window.clearTimeout(timer);
  }, [playing, dayIndex]);

  const style = {
    "--log-bg": palette.background,
    "--log-surface": palette.surface,
    "--log-wash": palette.wash,
    "--log-selected": palette.selected,
    "--log-ink": palette.ink,
    "--log-muted": palette.muted,
    "--log-grid": palette.grid,
    "--log-accent": palette.accent,
    "--log-low": palette.low,
    "--log-high": palette.high,
    "--log-signal": palette.signal,
    colorScheme: theme,
  } as CSSProperties;

  function showDay(date: string) {
    setSelection(null);
    setDateOverride({ base: selectedDate, date });
    window.history.replaceState(null, "", `/codex-log?date=${date}`);
  }

  function selectDate(value: string) {
    const date = parseDate(value);
    if (!date || date > today || pending) return;
    setPlaying(false);
    if (day?.date === date) return;
    if (days.some(entry => entry.date === date)) {
      showDay(date);
    } else if (date < windowStart || date > windowEnd) {
      setSelection(null);
      startTransition(() => router.push(`/codex-log?date=${date}`));
    }
  }

  function togglePlayback() {
    if (!playing && dayIndex === days.length - 1) showDay(days[0].date);
    setPlaying(!playing);
  }

  function toggleSelection(kind: Selection["kind"], id: string) {
    if (!day) return;
    setPlaying(false);
    setSelection(activeSelection?.kind === kind && activeSelection.id === id ? null : { date: day.date, kind, id });
  }

  return (
    <main style={style} className="min-h-dvh bg-(--log-bg) text-(--log-ink)">
      <div className="mx-auto w-full max-w-290 px-4 pb-12 sm:px-7 lg:px-10">
        <header className="flex flex-wrap items-center justify-between gap-3 py-4 sm:py-5">
          <h1 className="text-xl font-semibold">Codex 日报</h1>
          <div className="flex flex-wrap items-center gap-2 sm:gap-4">
            <div role="group" aria-label="面板主题" className="inline-flex gap-0.5 rounded-md border border-(--log-grid) p-0.5">
              {themeButtons.map(([mode, label, Icon]) => (
                <Button
                  key={mode}
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={label}
                  aria-pressed={theme === mode}
                  onClick={() => setTheme(mode)}
                  className="hover:bg-(--log-surface) hover:text-inherit aria-pressed:bg-(--log-selected) aria-pressed:text-(--log-accent)"
                >
                  <Icon />
                </Button>
              ))}
            </div>
            <div role="group" aria-label="切换统计日期" className="flex items-center gap-1">
              <Button
                type="button"
                variant="outline"
                size="icon"
                className={control}
                aria-label="上一个有用量的日期"
                disabled={pending || !previousDay}
                onClick={() => { if (previousDay) selectDate(previousDay.date); }}
              >
                <ChevronLeft />
              </Button>
              <Input
                type="date"
                aria-label="统计日期"
                value={day?.date ?? windowEnd}
                max={today}
                disabled={pending}
                onChange={event => selectDate(event.target.value)}
                className={cn("w-36 tabular-nums", control)}
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                className={control}
                aria-label="下一个有用量的日期"
                disabled={pending || !nextDay}
                onClick={() => { if (nextDay) selectDate(nextDay.date); }}
              >
                <ChevronRight />
              </Button>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={pending || !hasRankings || days.length < 2}
              className={control}
              onClick={togglePlayback}
            >
              {playing ? <><Pause />暂停播放</> : <><Play />按日播放</>}
            </Button>
          </div>
        </header>

        {day && peak ? (
          <section
            aria-labelledby="daily-total-title"
            aria-busy={pending}
            className="rounded-xl border border-(--log-grid) bg-(--log-surface) bg-[radial-gradient(ellipse_at_9%_0%,var(--log-wash),transparent_68%)] p-4 sm:p-7"
          >
            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-(--log-grid) pb-4">
              <div className="min-w-0">
                <p className="text-xs text-(--log-muted)">
                  <time dateTime={day.date}>{shortDate(day.date)}</time>
                </p>
                <h2 id="daily-total-title" className="mb-1 mt-2 text-base font-medium">当日 Token 用量</h2>
                <p className="flex flex-wrap items-baseline gap-x-2">
                  <span className="bg-linear-to-br from-(--log-ink) to-(--log-accent) bg-clip-text font-serif text-4xl leading-none text-transparent tabular-nums forced-colors:text-[CanvasText] min-[400px]:text-5xl sm:text-7xl">
                    {day.tokenTotal}
                  </span>
                  <span className="text-sm text-(--log-muted)">Token</span>
                </p>
                <p className="mt-2 text-xs text-(--log-muted)">
                  {day.tokenSource === "desktop" ? "Codex 桌面统计" : "会话用量合计"}
                  {delta === null ? "" : ` · 较前一天 ${delta > 0 ? "+" : ""}${delta.toFixed(1)}%`}
                </p>
              </div>
              <dl className="border-l border-(--log-grid) pl-3">
                <dt className="text-xs text-(--log-muted)">14 日峰值{peak.tokenTotal > 0 && ` · ${shortDate(peak.date)}`}</dt>
                <dd className="font-serif text-xl text-(--log-signal) tabular-nums sm:text-3xl">{peak.tokenTotal}</dd>
              </dl>
            </div>
            <figure className="mt-4 min-w-0" aria-labelledby="trend-title">
              <figcaption className="flex flex-wrap items-center justify-between gap-2">
                <h3 id="trend-title" className="text-sm font-semibold">14 日 Token 趋势</h3>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-(--log-muted)">
                  <span className="flex items-center gap-1.5"><i aria-hidden="true" className="h-0.5 w-3 bg-(--log-low)" />日均及以下</span>
                  <span className="flex items-center gap-1.5"><i aria-hidden="true" className="h-0.5 w-3 bg-(--log-high)" />高于日均</span>
                  <span className="tabular-nums">日均 {tokenNumber.format(Math.round(average))}</span>
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    className={cn(control, "min-h-8 motion-reduce:hidden")}
                    onClick={() => setReplay(count => count + 1)}
                  >
                    <RotateCcw />重播曲线
                  </Button>
                </div>
              </figcaption>
              <TokenTrend key={replay} days={days} selected={day} average={average} palette={palette} onSelect={selectDate} />
            </figure>
          </section>
        ) : (
          <section className="rounded-xl border border-(--log-grid) bg-(--log-surface) p-4 sm:p-7">
            <h2 className="text-base font-medium">14 日 Token 用量</h2>
            <p className="mt-2 text-sm text-(--log-muted)">该日期范围内暂无 Token 用量。</p>
          </section>
        )}

        <div className="mt-7 grid min-w-0 gap-8 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <section aria-labelledby="rank-title" className="min-w-0">
            <header className="flex flex-wrap items-baseline justify-between gap-2 border-b border-(--log-grid) pb-2.5">
              <h2 className="text-lg font-semibold" id="rank-title">任务消耗榜</h2>
              <span className="text-xs text-(--log-muted)">{tasks.length} 个任务 · Token</span>
            </header>
            {day && hasRankings && (
              <div className={cn("mt-2", !tasks.length && "hidden")}>
                <TaskRaceChart
                  tasks={tasks}
                  activeThread={activeThread}
                  palette={palette}
                  getTaskColor={getTaskColor}
                  sessionTokenTotal={day.sessionTokenTotal}
                  onSelect={id => toggleSelection("task", id)}
                />
              </div>
            )}
            <ol aria-label="当天任务排行" className="sr-only focus-within:not-sr-only focus-within:my-2 focus-within:space-y-1">
              {tasks.map(task => (
                <li key={task.threadId}>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    aria-pressed={activeThread === task.threadId}
                    className={cn(control, "h-auto w-full justify-start whitespace-normal aria-pressed:bg-(--log-selected) aria-pressed:text-[length:calc(var(--text-sm)*1.2)] aria-pressed:font-bold")}
                    onClick={() => toggleSelection("task", task.threadId)}
                  >
                    {task.title} · {tokenNumber.format(task.tokens)} Token
                  </Button>
                </li>
              ))}
            </ol>
            {!tasks.length && <p className="py-5 text-sm text-(--log-muted)">当天暂无任务记录</p>}
          </section>
          <section aria-labelledby="timeline-title" className="min-w-0 md:border-l md:border-(--log-grid) md:pl-7">
            <header className="flex flex-wrap items-baseline justify-between gap-2 border-b border-(--log-grid) pb-2.5">
              <h2 className="text-lg font-semibold" id="timeline-title">会话时间轴</h2>
              <p className="text-xs text-(--log-muted)">开始时间 · 上海时区</p>
            </header>
            {day?.sessions.length ? (
              <SessionTimeline
                day={day}
                linkedSessions={linkedSessions}
                activeTask={activeTask}
                selectedSessionId={activeSelection?.kind === "session" ? activeSelection.id : undefined}
                palette={palette}
                getTaskColor={getTaskColor}
                onSelect={id => toggleSelection("session", id)}
              />
            ) : (
              <p className="py-5 text-sm text-(--log-muted)">当天暂无会话记录</p>
            )}
          </section>
        </div>
        <span role="status" className="sr-only">
          {pending ? "正在读取日报" : day ? `${shortDate(day.date)}，${day.tokenTotal} Token` : "该日期范围内暂无 Token 用量"}
        </span>
      </div>
    </main>
  );
}

function SessionTimeline({ day, linkedSessions, activeTask, selectedSessionId, palette, getTaskColor, onSelect }: {
  day: UsageDay;
  linkedSessions: UsageSession[];
  activeTask: UsageTask | undefined;
  selectedSessionId: string | undefined;
  palette: UsagePalette;
  getTaskColor: (threadId: string) => string;
  onSelect: (id: string) => void;
}) {
  const [hoveredSession, setHoveredSession] = useState<{ date: string; id: string } | null>(null);
  const enlargedSessionId = hoveredSession?.date === day.date ? hoveredSession.id : selectedSessionId;
  const selectedSessions = useMemo(() => new Set(linkedSessions.map(s => s.id)), [linkedSessions]);
  const singleSession = linkedSessions.length === 1 ? linkedSessions[0] : undefined;
  const hoverSession = (id: string | null) => setHoveredSession(id === null ? null : { date: day.date, id });

  return (
    <>
      <SessionTimeChart
        sessions={day.sessions}
        selectedIds={selectedSessions}
        palette={palette}
        getTaskColor={getTaskColor}
        onSelect={onSelect}
        onHover={hoverSession}
      />
      <div aria-live="polite">
        {activeTask && (
          <p className="my-2 rounded-md bg-(--log-selected) px-3 py-2 text-xs wrap-anywhere">
            {singleSession
              ? `${formatSessionMinute(singleSession.minute)} · ${singleSession.title} · ${tokenNumber.format(singleSession.tokens)} Token`
              : `${activeTask.title} · ${linkedSessions.length} 个会话 · ${tokenNumber.format(activeTask.tokens)} Token`}
          </p>
        )}
      </div>
      <ol className="border-t border-(--log-grid) px-[8.34%]">
        {day.sessions.map(session => {
          const enlarged = session.id === enlargedSessionId;
          return (
            <li
              key={session.id}
              className={cn("relative border-b border-(--log-grid) last:border-0", enlarged && "z-10")}
              onPointerEnter={event => { if (event.pointerType !== "touch") hoverSession(session.id); }}
              onPointerLeave={() => hoverSession(null)}
            >
              <Button
                type="button"
                variant="ghost"
                aria-pressed={selectedSessions.has(session.id)}
                onClick={() => onSelect(session.id)}
                className={cn(
                  "grid h-auto min-h-12 w-full grid-cols-[3.4rem_minmax(0,1fr)_auto] justify-start gap-2 rounded-none px-2 py-2 text-left whitespace-normal transition-transform duration-200 hover:bg-(--log-surface) hover:text-inherit aria-pressed:bg-(--log-selected) motion-reduce:transition-none",
                  enlarged && "scale-120 bg-(--log-selected) shadow-md hover:bg-(--log-selected)",
                )}
              >
                <span className="text-xs text-(--log-accent) tabular-nums">{formatSessionMinute(session.minute)}</span>
                <span className="min-w-0">
                  <span className="block wrap-anywhere text-sm leading-snug">{session.title}</span>
                  <span className="text-xs text-(--log-muted)">{session.repository}</span>
                </span>
                <span className="text-right text-xs text-(--log-muted) tabular-nums">
                  {tokenNumber.format(session.tokens)}
                  <span className="hidden sm:inline"> Token</span>
                </span>
              </Button>
            </li>
          );
        })}
      </ol>
    </>
  );
}
