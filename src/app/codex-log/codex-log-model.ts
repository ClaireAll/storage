export type ThemeMode = "light" | "dark";

export type UsagePalette = {
  background: string;
  surface: string;
  wash: string;
  selected: string;
  ink: string;
  muted: string;
  grid: string;
  axis: string;
  low: string;
  high: string;
  accent: string;
  signal: string;
  tooltip: string;
  taskBars: readonly string[];
};

export const electricPalette: Record<ThemeMode, UsagePalette> = {
  light: {
    background: "#edf0fa", surface: "#fafbff", wash: "#e4e9ff", selected: "#e0e6ff",
    ink: "#20295a", muted: "#4d5978", grid: "#ced6eb", axis: "#8a76a5",
    low: "#3156d7", high: "#bc236e", accent: "#2949c7", signal: "#af1d66", tooltip: "#f0f2ff",
    taskBars: ["#365cdb", "#087e91", "#7750c8", "#178264", "#b4532f"],
  },
  dark: {
    background: "#0a1020", surface: "#101b33", wash: "#1c305c", selected: "#1c2a4c",
    ink: "#ecf3ff", muted: "#b5c4e1", grid: "#2a3b60", axis: "#7386ab",
    low: "#59dfff", high: "#ccf95a", accent: "#98b8ff", signal: "#d1fa72", tooltip: "#1a294b",
    taskBars: ["#7697ff", "#39bed3", "#aa8cf0", "#48c6a1", "#f5976c"],
  },
};

export type CodexSessionRow = {
  r_id: string;
  codex_thread_id: string | null;
  date: string;
  created_at: string | null;
  category: number | null;
  thread_title: string | null;
  token_count: number | null;
};

export type CodexReportRow = {
  date: string;
  desktop_token_total: number | null;
  token_calculated_at: string | null;
};

export type UsageSession = {
  id: string;
  threadId: string;
  title: string;
  repository: string;
  minute: number | null;
  tokens: number;
};

export type UsageDay = {
  date: string;
  tokenTotal: number;
  sessionTokenTotal: number;
  tokenSource: "desktop" | "sessions";
  sessions: UsageSession[];
};

export type UsageTask = Pick<UsageSession, "threadId" | "title" | "repository" | "tokens">;

export const DAY_COUNT = 14;
export const tokenNumber = new Intl.NumberFormat("zh-CN");

const shanghaiDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Shanghai", year: "numeric", month: "2-digit", day: "2-digit" });
const shanghaiTime = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Shanghai", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const repositoryLabels: Record<number, string> = {
  1: "fx-data-web / fv-web2",
  2: "skills",
  3: "chrome-plugin",
  4: "Storage",
  5: "2026",
  6: "money-tool",
  7: "fd-biz",
};

export const getShanghaiToday = () => shanghaiDate.format(new Date());

export function parseDate(value: unknown) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? undefined : value;
}

export function addDays(date: string, days: number) {
  const next = new Date(`${date}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString().slice(0, 10);
}

export function getWindowEnd(latest: string, selected: string) {
  return selected >= addDays(latest, 1 - DAY_COUNT) && selected <= latest ? latest : selected;
}

export function formatMinute(minute: number) {
  return `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
}

export function formatSessionMinute(minute: number | null) {
  return minute === null ? "时间未知" : formatMinute(minute);
}

function getSessionMinute(timestamp: string | null) {
  if (!timestamp) return null;
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return null;
  const [hours, minutes] = shanghaiTime.format(date).split(":").map(Number);
  return hours * 60 + minutes;
}

export function buildUsageDays(end: string, rows: CodexSessionRow[], reports: CodexReportRow[]): UsageDay[] {
  const sessionsByDate = new Map<string, UsageSession[]>();
  const desktopByDate = new Map<string, number>();

  for (const row of rows) {
    const sessions = sessionsByDate.get(row.date) ?? [];
    sessions.push({
      id: row.r_id,
      threadId: row.codex_thread_id || row.r_id,
      title: row.thread_title?.trim() || "未命名任务",
      repository: repositoryLabels[row.category ?? 0] ?? "其它",
      minute: getSessionMinute(row.created_at),
      tokens: Math.max(0, row.token_count ?? 0),
    });
    sessionsByDate.set(row.date, sessions);
  }

  for (const report of reports) {
    if (report.token_calculated_at && report.desktop_token_total !== null) {
      desktopByDate.set(report.date, Math.max(0, report.desktop_token_total));
    }
  }

  return Array.from({ length: DAY_COUNT }, (_, index): UsageDay => {
    const date = addDays(end, index + 1 - DAY_COUNT);
    const sessions = (sessionsByDate.get(date) ?? []).sort(
      (a, b) => (a.minute ?? Infinity) - (b.minute ?? Infinity) || a.id.localeCompare(b.id),
    );
    const sessionTokenTotal = sessions.reduce((total, session) => total + session.tokens, 0);
    const desktopTotal = desktopByDate.get(date);
    return {
      date,
      tokenTotal: desktopTotal ?? sessionTokenTotal,
      sessionTokenTotal,
      tokenSource: desktopTotal !== undefined ? "desktop" : "sessions",
      sessions,
    };
  }).filter((day) => day.tokenTotal > 0);
}

export function rankTasks(sessions: UsageSession[]) {
  const tasks = new Map<string, UsageTask>();
  for (const { threadId, title, repository, tokens } of sessions) {
    const task = tasks.get(threadId);
    if (task) task.tokens += tokens;
    else tasks.set(threadId, { threadId, title, repository, tokens });
  }
  return [...tasks.values()].sort((a, b) => b.tokens - a.tokens || a.threadId.localeCompare(b.threadId));
}
