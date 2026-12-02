"use client";

import { BarChart, CustomChart, LineChart, ScatterChart, type BarSeriesOption, type CustomSeriesOption, type LineSeriesOption, type ScatterSeriesOption } from "echarts/charts";
import { GridComponent, MarkLineComponent, MarkPointComponent, TooltipComponent, VisualMapComponent, type GridComponentOption, type TooltipComponentOption, type VisualMapComponentOption } from "echarts/components";
import { graphic, init, use as registerCharts, type ComposeOption, type ECElementEvent, type EChartsType } from "echarts/core";
import { SVGRenderer } from "echarts/renderers";
import { useEffect, useEffectEvent, useMemo, useRef, type CSSProperties, type MouseEvent } from "react";
import { formatMinute, tokenNumber, type UsageDay, type UsagePalette, type UsageSession, type UsageTask } from "./codex-log-model";

registerCharts([BarChart, CustomChart, LineChart, ScatterChart, GridComponent, TooltipComponent, VisualMapComponent, MarkLineComponent, MarkPointComponent, SVGRenderer]);

type ChartOption = ComposeOption<BarSeriesOption | CustomSeriesOption | LineSeriesOption | ScatterSeriesOption | GridComponentOption | TooltipComponentOption | VisualMapComponentOption>;
type ChartMarker = { date: string; tokens: number; color: string };

const compactTokens = new Intl.NumberFormat("zh-CN", { notation: "compact", maximumFractionDigits: 1 });
const baseTooltip = (palette: UsagePalette): TooltipComponentOption => ({
  confine: true,
  renderMode: "richText",
  backgroundColor: palette.tooltip,
  borderColor: palette.axis,
  textStyle: { color: palette.ink },
});

function pulseAfterRender(chart: EChartsType, marker: ChartMarker) {
  let ring: InstanceType<typeof graphic.Circle> | undefined;
  const renderer = chart.getZr();
  function showRing() {
    chart.off("finished", showRing);
    const position = chart.convertToPixel({ seriesIndex: 0 }, [marker.date, marker.tokens]);
    if (!Array.isArray(position) || !position.every(Number.isFinite)) return;
    const [x, y] = position;
    ring = new graphic.Circle({
      x, y, z: 20, silent: true,
      shape: { cx: 0, cy: 0, r: 7 },
      style: { fill: "none", stroke: marker.color, opacity: .75 },
    });
    renderer.add(ring);
    ring.animateTo({ scaleX: 2.5, scaleY: 2.5, style: { opacity: 0 } }, {
      duration: 300,
      easing: "cubicOut",
      done: () => {
        if (ring) renderer.remove(ring);
        ring = undefined;
      },
    });
  }
  chart.on("finished", showRing);
  return () => {
    chart.off("finished", showRing);
    if (ring) {
      ring.stopAnimation();
      renderer.remove(ring);
    }
  };
}

function EChart({ option, marker, onPoint, onPointHover, onPlotClick, onCategory, className, label, style }: {
  option: ChartOption;
  marker?: ChartMarker;
  onPoint?: (id: string) => void;
  onPointHover?: (id: string | null) => void;
  onPlotClick?: (instance: EChartsType, x: number, y: number) => void;
  onCategory?: (category: string) => void;
  className: string;
  label: string;
  style?: CSSProperties;
}) {
  const element = useRef<HTMLDivElement>(null);
  const chart = useRef<EChartsType>(null);
  const disposePulse = useRef<(() => void) | null>(null);
  const pulsedDate = useRef<string>(null);
  const tracksPointHover = onPointHover !== undefined;

  const applyOptions = useEffectEvent((instance: EChartsType) => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    disposePulse.current?.();
    disposePulse.current = null;
    if (!reduceMotion && marker && pulsedDate.current !== marker.date) {
      pulsedDate.current = marker.date;
      disposePulse.current = pulseAfterRender(instance, marker);
    }
    instance.setOption({ ...option, animation: !reduceMotion });
  });
  const selectPoint = useEffectEvent((event: ECElementEvent) => {
    if (event.componentType === "series") onPoint?.(event.name);
    if (event.componentType === "yAxis" && typeof event.value === "string") onCategory?.(event.value);
  });
  const hoverPoint = useEffectEvent((event: ECElementEvent) => {
    if (event.componentType === "series") onPointHover?.(event.name);
  });
  const leavePoint = useEffectEvent(() => onPointHover?.(null));

  useEffect(() => {
    const target = element.current;
    if (!target) return;

    const resize = new ResizeObserver(([{ contentRect }]) => {
      const width = Math.floor(contentRect.width);
      const height = Math.floor(contentRect.height);
      if (!width || !height) return;

      const current = chart.current;
      if (current) {
        if (width !== current.getWidth() || height !== current.getHeight()) current.resize({ width, height });
        return;
      }

      const instance = init(target, undefined, { renderer: "svg", width, height });
      chart.current = instance;
      instance.on("click", selectPoint);
      if (tracksPointHover) {
        instance.on("mouseover", hoverPoint);
        instance.on("mouseout", leavePoint);
        instance.on("globalout", leavePoint);
      }
      applyOptions(instance);
    });
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const refreshMotion = () => { if (chart.current) applyOptions(chart.current); };
    resize.observe(target);
    motion.addEventListener("change", refreshMotion);
    return () => {
      resize.disconnect();
      motion.removeEventListener("change", refreshMotion);
      disposePulse.current?.();
      disposePulse.current = null;
      pulsedDate.current = null;
      chart.current?.dispose();
      chart.current = null;
    };
  }, [tracksPointHover]);

  useEffect(() => {
    if (chart.current) applyOptions(chart.current);
  }, [option]);

  function handlePlotClick(event: MouseEvent<HTMLDivElement>) {
    if (!chart.current || !onPlotClick) return;
    const { left, top } = event.currentTarget.getBoundingClientRect();
    onPlotClick(chart.current, event.clientX - left, event.clientY - top);
  }

  return <div ref={element} className={className} style={style} role="img" aria-label={label} onClickCapture={onPlotClick ? handlePlotClick : undefined} />;
}

export function TokenTrend({ days, selected, average, palette, onSelect }: {
  days: UsageDay[];
  selected: UsageDay;
  average: number;
  palette: UsagePalette;
  onSelect: (date: string) => void;
}) {
  const option = useMemo<ChartOption>(() => ({
    animationDuration: 650,
    animationDurationUpdate: 260,
    grid: { top: 18, bottom: 32, left: 51, right: 15 },
    tooltip: { ...baseTooltip(palette), trigger: "axis", valueFormatter: value => `${tokenNumber.format(Number(Array.isArray(value) ? value[1] : value))} Token` },
    xAxis: {
      type: "category",
      data: days.map(({ date }) => date),
      axisTick: { show: false },
      axisLine: { lineStyle: { color: palette.grid } },
      axisLabel: { hideOverlap: true, color: value => value === selected.date ? palette.signal : palette.muted, formatter: value => value.slice(5).replace("-", "/") },
      splitLine: { show: true, lineStyle: { color: palette.grid } },
    },
    yAxis: { type: "value", min: 0, minInterval: 1, splitNumber: 4, axisLabel: { color: palette.muted, formatter: value => compactTokens.format(Number(value)) }, splitLine: { lineStyle: { color: palette.grid } } },
    visualMap: { type: "piecewise", show: false, dimension: 1, seriesIndex: 0, pieces: [
      { gte: 0, lte: average, color: palette.low },
      { gt: average, lte: Math.max(...days.map(day => day.tokenTotal)) + 1, color: palette.high },
    ] },
    series: [{
      id: "daily-tokens",
      name: "Token 用量",
      type: "line",
      data: days.map(({ date, tokenTotal }) => [date, tokenTotal]),
      smooth: true,
      showSymbol: true,
      showAllSymbol: true,
      symbol: "circle",
      symbolSize: 7,
      lineStyle: { width: 3 },
      areaStyle: { color: { type: "linear", x: 0, y: 0, x2: 0, y2: 1, colorStops: [
        { offset: 0, color: `${palette.high}40` }, { offset: .6, color: `${palette.low}22` }, { offset: 1, color: `${palette.low}00` },
      ] } },
      markLine: { silent: true, symbol: "none", label: { show: false }, data: [
        { name: "日均", yAxis: average, lineStyle: { type: "dashed", color: palette.axis } },
        { name: "选中日期", xAxis: selected.date, lineStyle: { type: "dashed", color: palette.signal, opacity: .7 } },
      ] },
      markPoint: { silent: true, symbol: "circle", symbolSize: 13, label: { show: false }, itemStyle: { color: palette.signal, borderColor: palette.surface, borderWidth: 2, shadowColor: palette.signal, shadowBlur: 10 }, data: [{ name: "选中日期", coord: [selected.date, selected.tokenTotal] }] },
    }],
  }), [average, days, palette, selected.date, selected.tokenTotal]);

  function selectNearbyDay(chart: EChartsType, x: number, y: number) {
    let nearestDate: string | undefined;
    let nearestDistance = 16 ** 2;
    for (const { date, tokenTotal } of days) {
      const [pointX, pointY] = chart.convertToPixel({ seriesIndex: 0 }, [date, tokenTotal]);
      const distance = (pointX - x) ** 2 + (pointY - y) ** 2;
      if (distance <= nearestDistance) {
        nearestDate = date;
        nearestDistance = distance;
      }
    }
    if (nearestDate) onSelect(nearestDate);
  }

  return (
    <EChart
      option={option}
      marker={{ date: selected.date, tokens: selected.tokenTotal, color: palette.signal }}
      onPlotClick={selectNearbyDay}
      className="h-54 w-full sm:h-66"
      label="14 日 Token 用量趋势，点击日期圆点或使用统计日期控件查看当天任务和会话"
    />
  );
}

const taskBarHeight = 30;
const taskLabelSize = 12;
const activeTaskScale = 1.2;

export function TaskRaceChart({ tasks, activeThread, palette, getTaskColor, sessionTokenTotal, onSelect }: {
  tasks: UsageTask[];
  activeThread?: string;
  palette: UsagePalette;
  getTaskColor: (threadId: string) => string;
  sessionTokenTotal: number;
  onSelect: (threadId: string) => void;
}) {
  const maximumTokens = Math.max(1, tasks[0]?.tokens ?? 0);
  const tasksById = useMemo(() => new Map(tasks.map(task => [task.threadId, task])), [tasks]);
  const activeTask = activeThread ? tasksById.get(activeThread) : undefined;
  const option = useMemo<ChartOption>(() => ({
    animationDuration: 360,
    animationDurationUpdate: 550,
    animationEasingUpdate: "cubicInOut",
    grid: { top: 5, right: 95, bottom: 25, left: 115 },
    xAxis: {
      type: "value", max: Math.ceil(maximumTokens * activeTaskScale), splitNumber: 4, minInterval: 1,
      axisLabel: { hideOverlap: true, showMaxLabel: false, color: palette.muted, formatter: value => compactTokens.format(Number(value)) },
      splitLine: { lineStyle: { color: palette.grid } },
    },
    yAxis: {
      type: "category", inverse: true, triggerEvent: true,
      data: tasks.map(({ threadId }) => threadId === activeThread ? {
        value: threadId,
        textStyle: { color: getTaskColor(threadId), fontSize: taskLabelSize * activeTaskScale, fontWeight: "bold" },
      } : threadId),
      axisLine: { show: false }, axisTick: { show: false },
      axisLabel: {
        interval: 0, width: 105, overflow: "truncate", fontSize: taskLabelSize, color: palette.ink,
        formatter: id => tasksById.get(id)?.title ?? "",
      },
      animationDuration: 260, animationDurationUpdate: 380,
    },
    tooltip: {
      ...baseTooltip(palette),
      trigger: "item",
      formatter: params => {
        if (Array.isArray(params)) return "";
        const task = tasksById.get(params.name);
        if (!task) return "";
        const share = sessionTokenTotal ? (task.tokens / sessionTokenTotal * 100).toFixed(1) : "0.0";
        return `${task.title}\n${task.repository} · ${tokenNumber.format(task.tokens)} Token · ${share}%`;
      },
    },
    series: [{
      id: "ranked-tokens", type: "bar", name: "Token", realtimeSort: true, barWidth: taskBarHeight,
      label: {
        show: true, position: "right", valueAnimation: true, color: palette.ink, fontSize: taskLabelSize,
        formatter: ({ value }) => tokenNumber.format(Math.round(Number(value))),
      },
      data: tasks.map(({ threadId: id, tokens }) => ({
        id, name: id, value: tokens,
        label: { show: id !== activeThread },
        itemStyle: {
          color: getTaskColor(id),
          // Keep the original length in the bar series so realtimeSort uses the actual count.
          opacity: id === activeThread ? 0 : activeTask ? .84 : 1,
          borderRadius: [0, 4, 4, 0],
        },
      })),
    }, {
      id: "selected-task", type: "custom", z: 4,
      encode: { x: 0, y: 1 },
      data: activeTask ? [{ id: activeTask.threadId, name: activeTask.threadId, value: [activeTask.tokens, activeTask.threadId] }] : [],
      renderItem: (_params, api) => {
        if (!activeTask) return;
        const color = getTaskColor(activeTask.threadId);
        const [left, center] = api.coord([0, activeTask.threadId]);
        const [right] = api.coord([activeTask.tokens, activeTask.threadId]);
        const width = Math.max(2, right - left);
        return {
          type: "group", x: left, y: center, scaleX: activeTaskScale, scaleY: activeTaskScale,
          enterFrom: { scaleX: 1, scaleY: 1 },
          transition: ["x", "y", "scaleX", "scaleY"],
          children: [
            { type: "rect", shape: { x: 0, y: -taskBarHeight / 2, width, height: taskBarHeight, r: [0, 4, 4, 0] }, style: { fill: color } },
            { type: "text", style: { x: width + 6, y: 0, text: tokenNumber.format(activeTask.tokens), fill: color, verticalAlign: "middle", fontSize: taskLabelSize, fontWeight: "bold" } },
          ],
        };
      },
    }],
  }), [activeTask, activeThread, getTaskColor, maximumTokens, palette, sessionTokenTotal, tasks, tasksById]);

  const selectTask = (id: string) => { if (tasksById.has(id)) onSelect(id); };

  return (
    <EChart
      option={option}
      onPoint={selectTask}
      onCategory={selectTask}
      className="w-full"
      style={{ height: tasks.length * 42 + 30 }}
      label="全部任务的 Token 用量排名，按 Tab 可打开任务列表"
    />
  );
}

export function SessionTimeChart({ sessions, selectedIds, palette, getTaskColor, onSelect, onHover }: {
  sessions: UsageSession[];
  selectedIds: ReadonlySet<string>;
  palette: UsagePalette;
  getTaskColor: (threadId: string) => string;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
}) {
  const pointSessions = useMemo(
    () => sessions.filter((s): s is UsageSession & { minute: number } => s.minute !== null),
    [sessions],
  );
  const startMinute = pointSessions[0]?.minute ?? 0;
  const endMinute = pointSessions.at(-1)?.minute ?? startMinute;
  const singleMinute = startMinute === endMinute;
  const interval = singleMinute ? 1 : [5, 15, 30, 60, 120, 180, 240, 360].find(step => step >= (endMinute - startMinute) / 4) ?? 360;

  const option = useMemo<ChartOption>(() => {
    const maximum = pointSessions.reduce((max, session) => Math.max(max, session.tokens), 1);
    return {
      animationDuration: 260,
      grid: { top: 6, bottom: 22, left: 18, right: 18 },
      tooltip: {
        ...baseTooltip(palette),
        trigger: "item",
        formatter: params => {
          if (Array.isArray(params)) return "";
          const session = pointSessions[params.dataIndex];
          return session ? `${formatMinute(session.minute)} · ${tokenNumber.format(session.tokens)} Token` : "";
        },
      },
      xAxis: {
        type: "value", min: singleMinute ? startMinute - 1 : startMinute, max: singleMinute ? endMinute + 1 : endMinute, interval,
        axisLabel: {
          hideOverlap: true, showMinLabel: true, showMaxLabel: true, color: palette.muted,
          formatter: value => !singleMinute || Number(value) === startMinute ? formatMinute(Number(value)) : "",
        },
        axisLine: { show: true, lineStyle: { color: palette.axis } },
        splitLine: { show: false }, axisTick: { show: false },
      },
      yAxis: { type: "value", min: 0, max: 2, show: false },
      series: [{ id: "session-times", type: "scatter", data: pointSessions.map((session, index) => ({
        id: session.id, name: session.id,
        value: [session.minute, index % 2 ? .8 : 1.2],
        symbolSize: 8 + Math.sqrt(session.tokens / maximum) * 10,
        itemStyle: {
          color: getTaskColor(session.threadId),
          borderColor: selectedIds.has(session.id) ? palette.ink : palette.surface,
          borderWidth: 1.5,
          opacity: 1,
        },
      })) }],
    };
  }, [endMinute, getTaskColor, interval, palette, pointSessions, selectedIds, singleMinute, startMinute]);

  if (!pointSessions.length) return null;
  const timeLabel = singleMinute ? formatMinute(startMinute) : `${formatMinute(startMinute)} 至 ${formatMinute(endMinute)}`;
  return (
    <EChart
      option={option}
      onPoint={onSelect}
      onPointHover={onHover}
      className="my-2 h-17 w-full"
      label={`上海时间 ${timeLabel} 的会话开始时间分布`}
    />
  );
}
