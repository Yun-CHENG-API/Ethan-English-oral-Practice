import { useMemo, useState } from "react";

interface CheckInCalendarCardProps {
  checkedInDates: string[];
  dailyCheckInCounts: Record<string, number>;
}

type CalendarViewMode = "month" | "week";

const WEEKDAY_LABELS = ["一", "二", "三", "四", "五", "六", "日"];
const DAILY_FULL_COUNT = 5; // 5 check-in/practice actions = 100% full square

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getMondayOfWeek(date: Date): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = copy.getDay(); // 0 = Sun, 1 = Mon...
  const diff = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + diff);
  return copy;
}

function getTileStyle(count: number): {
  containerBg: string;
  borderClass: string;
  fillClass: string;
  textClass: string;
  label: string;
  fillPct: number;
} {
  if (count <= 0) {
    return {
      containerBg: "bg-surface-low",
      borderClass: "border-outline-variant",
      fillClass: "bg-transparent",
      textClass: "text-on-surface-variant",
      label: "未打卡",
      fillPct: 0,
    };
  }
  const fillPct = Math.min(100, Math.round((count / DAILY_FULL_COUNT) * 100));
  if (count <= 2) {
    return {
      containerBg: "bg-tertiary-container/60",
      borderClass: "border-tertiary/55",
      fillClass: "bg-tertiary/80",
      textClass: "text-on-tertiary-container",
      label: "轻度打卡",
      fillPct,
    };
  }
  if (count <= 4) {
    return {
      containerBg: "bg-primary-container/70",
      borderClass: "border-primary/65",
      fillClass: "bg-primary/85",
      textClass: "text-on-primary-container",
      label: "扎实达标",
      fillPct,
    };
  }
  return {
    containerBg: "bg-spark-gold-soft",
    borderClass: "border-spark-gold",
    fillClass: "bg-spark-gold",
    textClass: "text-white",
    label: "满格冲刺",
    fillPct: 100,
  };
}

export function CheckInCalendarCard({
  checkedInDates,
  dailyCheckInCounts,
}: CheckInCalendarCardProps) {
  const today = useMemo(() => new Date(), []);
  const todayIso = useMemo(() => toIsoDate(today), [today]);

  const [viewMode, setViewMode] = useState<CalendarViewMode>("month");
  const [monthCursor, setMonthCursor] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1)
  );
  const [weekOffset, setWeekOffset] = useState(0);
  const [selectedIso, setSelectedIso] = useState<string>(todayIso);

  const countForDate = (iso: string): number => {
    const explicit = dailyCheckInCounts?.[iso] ?? 0;
    if (explicit > 0) return explicit;
    return checkedInDates.includes(iso) ? 1 : 0;
  };

  // Build month grid cells (aligned Monday -> Sunday)
  const monthCells = useMemo(() => {
    const year = monthCursor.getFullYear();
    const month = monthCursor.getMonth();
    const firstDay = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const leadingBlanks = (firstDay.getDay() + 6) % 7; // Mon=0 .. Sun=6

    const cells: Array<{ date: Date | null; iso: string | null }> = [];
    for (let i = 0; i < leadingBlanks; i++) {
      cells.push({ date: null, iso: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(year, month, d);
      cells.push({ date: dt, iso: toIsoDate(dt) });
    }
    return cells;
  }, [monthCursor]);

  // Build 7-day week cells (Monday -> Sunday)
  const weekCells = useMemo(() => {
    const monday = getMondayOfWeek(today);
    monday.setDate(monday.getDate() + weekOffset * 7);
    return Array.from({ length: 7 }, (_, i) => {
      const dt = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
      return { date: dt, iso: toIsoDate(dt) };
    });
  }, [today, weekOffset]);

  // Period summary metrics
  const periodStats = useMemo(() => {
    const targetDates =
      viewMode === "month"
        ? monthCells.filter((c) => c.iso !== null).map((c) => c.iso!)
        : weekCells.map((c) => c.iso);

    let activeDays = 0;
    let totalCount = 0;
    for (const iso of targetDates) {
      const c = countForDate(iso);
      if (c > 0) {
        activeDays += 1;
        totalCount += c;
      }
    }
    return { activeDays, totalCount };
  }, [viewMode, monthCells, weekCells, checkedInDates, dailyCheckInCounts]);

  const periodTitle = useMemo(() => {
    if (viewMode === "month") {
      return `${monthCursor.getFullYear()}年${monthCursor.getMonth() + 1}月`;
    }
    const start = weekCells[0].date;
    const end = weekCells[6].date;
    return `${start.getMonth() + 1}/${start.getDate()} - ${end.getMonth() + 1}/${end.getDate()}`;
  }, [viewMode, monthCursor, weekCells]);

  const handlePrev = () => {
    if (viewMode === "month") {
      setMonthCursor((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
    } else {
      setWeekOffset((w) => w - 1);
    }
  };

  const handleNext = () => {
    if (viewMode === "month") {
      setMonthCursor((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
    } else {
      setWeekOffset((w) => w + 1);
    }
  };

  const handleJumpToday = () => {
    setMonthCursor(new Date(today.getFullYear(), today.getMonth(), 1));
    setWeekOffset(0);
    setSelectedIso(todayIso);
  };

  const selectedCount = countForDate(selectedIso);
  const selectedStyle = getTileStyle(selectedCount);
  const [, selMonth, selDay] = selectedIso.split("-");

  return (
    <section
      aria-label="学习打卡日历"
      className="bg-surface-lowest rounded-xl border border-outline-variant p-4 shadow-sm space-y-3"
    >
      {/* Header + Month / Week Toggle */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="font-headline text-[16px] font-bold text-on-surface">打卡成长日历</h2>
          <p className="font-label text-[11px] text-on-surface-variant">
            方块颜色区分状态 · 填充高度代表当日练习次数
          </p>
        </div>

        <div
          role="tablist"
          aria-label="日历视图切换"
          className="inline-flex p-0.5 rounded-full bg-surface-low border border-outline-variant shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === "month"}
            onClick={() => setViewMode("month")}
            className={`min-h-[32px] px-3 rounded-full font-headline text-[12px] font-bold cursor-pointer stitch-transition ${
              viewMode === "month"
                ? "bg-primary text-on-primary shadow-xs"
                : "text-on-surface-variant"
            }`}
          >
            按月
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === "week"}
            onClick={() => setViewMode("week")}
            className={`min-h-[32px] px-3 rounded-full font-headline text-[12px] font-bold cursor-pointer stitch-transition ${
              viewMode === "week"
                ? "bg-primary text-on-primary shadow-xs"
                : "text-on-surface-variant"
            }`}
          >
            按周
          </button>
        </div>
      </div>

      {/* Period Navigation Bar */}
      <div className="flex items-center justify-between gap-2 bg-surface-low rounded-lg px-2.5 py-1.5 border border-outline-variant">
        <button
          type="button"
          aria-label={viewMode === "month" ? "上个月" : "上一周"}
          onClick={handlePrev}
          className="w-8 h-8 rounded-full inline-flex items-center justify-center text-on-surface hover:bg-surface-lowest cursor-pointer active:scale-95"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            chevron_left
          </span>
        </button>

        <div className="flex items-center gap-2">
          <span className="font-headline text-[14px] font-bold text-on-surface">{periodTitle}</span>
          <span className="font-mono text-[11px] font-semibold text-primary bg-primary-container px-2 py-0.5 rounded-full tabular-nums">
            {periodStats.activeDays}天 · {periodStats.totalCount}次
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleJumpToday}
            className="px-2 py-1 rounded-full text-[11px] font-headline font-bold text-primary hover:bg-surface-lowest cursor-pointer"
          >
            今
          </button>
          <button
            type="button"
            aria-label={viewMode === "month" ? "下个月" : "下一周"}
            onClick={handleNext}
            className="w-8 h-8 rounded-full inline-flex items-center justify-center text-on-surface hover:bg-surface-lowest cursor-pointer active:scale-95"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              chevron_right
            </span>
          </button>
        </div>
      </div>

      {/* Weekday Header Row */}
      <div className="grid grid-cols-7 gap-1.5 text-center">
        {WEEKDAY_LABELS.map((w) => (
          <span
            key={w}
            className="font-label text-[11px] font-semibold text-on-surface-variant"
          >
            {w}
          </span>
        ))}
      </div>

      {/* Calendar Square Grid */}
      {viewMode === "month" ? (
        <div className="grid grid-cols-7 gap-1.5">
          {monthCells.map((cell, idx) => {
            if (!cell.date || !cell.iso) {
              return <div key={`blank-${idx}`} className="aspect-square" aria-hidden="true" />;
            }
            const count = countForDate(cell.iso);
            const tile = getTileStyle(count);
            const isToday = cell.iso === todayIso;
            const isSelected = cell.iso === selectedIso;

            return (
              <button
                key={cell.iso}
                type="button"
                onClick={() => setSelectedIso(cell.iso!)}
                aria-label={`${cell.iso}，打卡 ${count} 次`}
                className={`relative aspect-square rounded-lg border overflow-hidden flex items-center justify-center cursor-pointer stitch-transition active:scale-95 ${
                  tile.containerBg
                } ${tile.borderClass} ${
                  isSelected
                    ? "ring-2 ring-primary ring-offset-1"
                    : isToday
                    ? "ring-2 ring-secondary/70"
                    : ""
                }`}
              >
                {/* Bottom-up proportional fill bar representing daily check-in count */}
                {tile.fillPct > 0 && (
                  <span
                    aria-hidden="true"
                    className={`absolute inset-x-0 bottom-0 transition-all duration-300 ${tile.fillClass}`}
                    style={{ height: `${tile.fillPct}%` }}
                  />
                )}
                <span
                  className={`relative z-10 font-mono text-[12px] font-bold tabular-nums leading-none ${
                    tile.fillPct >= 60 ? "text-white drop-shadow-xs" : tile.textClass
                  }`}
                >
                  {cell.date.getDate()}
                </span>
                {isToday && (
                  <span
                    aria-hidden="true"
                    className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-secondary z-10"
                  />
                )}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-7 gap-2">
          {weekCells.map((cell) => {
            const count = countForDate(cell.iso);
            const tile = getTileStyle(count);
            const isToday = cell.iso === todayIso;
            const isSelected = cell.iso === selectedIso;

            return (
              <button
                key={cell.iso}
                type="button"
                onClick={() => setSelectedIso(cell.iso)}
                aria-label={`${cell.iso}，打卡 ${count} 次`}
                className="flex flex-col items-center gap-1 cursor-pointer group"
              >
                <div
                  className={`relative w-full aspect-square rounded-xl border overflow-hidden flex flex-col items-center justify-center stitch-transition group-active:scale-95 ${
                    tile.containerBg
                  } ${tile.borderClass} ${
                    isSelected
                      ? "ring-2 ring-primary ring-offset-1"
                      : isToday
                      ? "ring-2 ring-secondary/70"
                      : ""
                  }`}
                >
                  {tile.fillPct > 0 && (
                    <span
                      aria-hidden="true"
                      className={`absolute inset-x-0 bottom-0 transition-all duration-300 ${tile.fillClass}`}
                      style={{ height: `${tile.fillPct}%` }}
                    />
                  )}
                  <span
                    className={`relative z-10 font-mono text-[13px] font-bold tabular-nums ${
                      tile.fillPct >= 60 ? "text-white drop-shadow-xs" : tile.textClass
                    }`}
                  >
                    {cell.date.getDate()}
                  </span>
                </div>
                <span
                  className={`font-mono text-[10px] font-bold tabular-nums ${
                    count > 0 ? "text-primary" : "text-on-surface-variant"
                  }`}
                >
                  {count > 0 ? `${count}次` : "-"}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Selected Day Inspector Strip */}
      <div className="p-2.5 rounded-lg bg-surface-low border border-outline-variant flex items-center justify-between gap-2 text-[12px]">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`w-5 h-5 rounded-md border overflow-hidden relative shrink-0 ${selectedStyle.containerBg} ${selectedStyle.borderClass}`}
            aria-hidden="true"
          >
            {selectedStyle.fillPct > 0 && (
              <span
                className={`absolute inset-x-0 bottom-0 ${selectedStyle.fillClass}`}
                style={{ height: `${selectedStyle.fillPct}%` }}
              />
            )}
          </span>
          <span className="font-headline font-bold text-on-surface truncate">
            {Number(selMonth)}月{Number(selDay)}日{selectedIso === todayIso ? "（今天）" : ""} ·{" "}
            {selectedCount > 0 ? `已打卡 ${selectedCount} 次` : "暂无打卡"}
          </span>
        </div>
        <span className="font-mono text-[11px] font-bold text-primary shrink-0 tabular-nums">
          {selectedStyle.label} {selectedStyle.fillPct}%
        </span>
      </div>

      {/* Compact Color & Fill Ratio Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[11px] text-on-surface-variant">
        <div className="flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded-[4px] bg-surface-low border border-outline-variant inline-block" />
          <span>未打卡</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="relative w-3.5 h-3.5 rounded-[4px] bg-tertiary-container/60 border border-tertiary/60 overflow-hidden inline-block">
            <span className="absolute inset-x-0 bottom-0 h-[40%] bg-tertiary/80" />
          </span>
          <span>1-2次</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="relative w-3.5 h-3.5 rounded-[4px] bg-primary-container/70 border border-primary/70 overflow-hidden inline-block">
            <span className="absolute inset-x-0 bottom-0 h-[75%] bg-primary/85" />
          </span>
          <span>3-4次</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="relative w-3.5 h-3.5 rounded-[4px] bg-spark-gold border border-spark-gold overflow-hidden inline-block" />
          <span>5次+满格</span>
        </div>
      </div>
    </section>
  );
}
