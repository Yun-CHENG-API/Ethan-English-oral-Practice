import type { LanguageRadarScores } from "../types/learning";

interface LanguageRadarChartProps {
  scores: LanguageRadarScores;
  isEvaluated: boolean;
  levelLabel: string;
  onStartAssessment: () => void;
}

const AXES: Array<{
  key: keyof LanguageRadarScores;
  label: string;
  shortEn: string;
  angleDeg: number;
}> = [
  { key: "speaking", label: "口语表达", shortEn: "SPEAK", angleDeg: -90 },
  { key: "listening", label: "听力能力", shortEn: "LISTEN", angleDeg: -18 },
  { key: "reading", label: "阅读理解", shortEn: "READ", angleDeg: 54 },
  { key: "grammar", label: "语法掌握", shortEn: "GRAMMAR", angleDeg: 126 },
  { key: "writing", label: "写作能力", shortEn: "WRITE", angleDeg: 198 },
];

const CX = 150;
const CY = 126;
const MAX_R = 76;
const RINGS = [20, 40, 60, 80, 100];

function polarToCartesian(angleDeg: number, radius: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: CX + radius * Math.cos(rad),
    y: CY + radius * Math.sin(rad),
  };
}

export function LanguageRadarChart({
  scores,
  isEvaluated,
  levelLabel,
  onStartAssessment,
}: LanguageRadarChartProps) {
  const overall = Math.round(
    (scores.speaking + scores.listening + scores.reading + scores.grammar + scores.writing) / 5
  );

  const dataPoints = AXES.map((axis) => {
    const val = Math.max(12, Math.min(100, Math.round(scores[axis.key] || 0)));
    const pt = polarToCartesian(axis.angleDeg, (val / 100) * MAX_R);
    return { ...axis, value: val, ...pt };
  });

  const polygonPoints = dataPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

  return (
    <div className="rounded-xl bg-surface-low border border-outline-variant p-3.5 space-y-2.5">
      {/* Header Row — Baseball Player Scouting Card Style */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span
              className="material-symbols-outlined ms-filled text-[18px] text-primary"
              aria-hidden="true"
            >
              radar
            </span>
            <h3 className="font-headline text-[15px] font-bold text-on-surface">
              五维语言能力雷达图
            </h3>
          </div>
          <p className="text-[11px] text-on-surface-variant mt-0.5 truncate">
            {isEvaluated
              ? `基于 5 分钟 AI 定级实测 · ${levelLabel}`
              : "当前为初始预估值 · 完成 5 分钟自测生成真实能力图"}
          </p>
        </div>

        <div className="text-right shrink-0">
          <span className="font-mono text-[22px] font-extrabold text-primary leading-none tabular-nums block">
            {overall}
          </span>
          <span className="font-label text-[10px] font-bold text-on-surface-variant uppercase tracking-wide">
            综合评分
          </span>
        </div>
      </div>

      {/* Crisp Pentagon SVG Radar Chart */}
      <div className="w-full flex items-center justify-center">
        <svg
          viewBox="0 0 300 248"
          className="w-full max-w-[295px] h-auto overflow-visible"
          role="img"
          aria-label={`语言五维能力雷达图：口语${scores.speaking}，听力${scores.listening}，阅读${scores.reading}，语法${scores.grammar}，写作${scores.writing}`}
        >
          <defs>
            <linearGradient id="lingoRadarFill" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.42" />
              <stop offset="100%" stopColor="var(--tertiary)" stopOpacity="0.22" />
            </linearGradient>
          </defs>

          {/* Concentric Pentagon Grid Rings */}
          {RINGS.map((ring) => {
            const pts = AXES.map((a) => {
              const p = polarToCartesian(a.angleDeg, (ring / 100) * MAX_R);
              return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
            }).join(" ");
            return (
              <polygon
                key={ring}
                points={pts}
                fill={ring === 100 ? "var(--surface-lowest)" : "none"}
                fillOpacity={ring === 100 ? 0.65 : 0}
                stroke="var(--outline-variant)"
                strokeWidth={ring === 100 ? 1.4 : 0.9}
                strokeDasharray={ring === 60 ? "3 2" : undefined}
              />
            );
          })}

          {/* Spokes from Center */}
          {AXES.map((axis) => {
            const edge = polarToCartesian(axis.angleDeg, MAX_R);
            return (
              <line
                key={axis.key}
                x1={CX}
                y1={CY}
                x2={edge.x}
                y2={edge.y}
                stroke="var(--outline-variant)"
                strokeWidth={0.9}
              />
            );
          })}

          {/* Score Polygon Fill & Crisp Stroke */}
          <polygon
            points={polygonPoints}
            fill="url(#lingoRadarFill)"
            stroke="var(--primary)"
            strokeWidth={2.4}
            strokeLinejoin="round"
          />

          {/* Vertex Dots */}
          {dataPoints.map((pt) => (
            <circle
              key={pt.key}
              cx={pt.x}
              cy={pt.y}
              r={4.2}
              fill="var(--surface-lowest)"
              stroke="var(--secondary)"
              strokeWidth={2.4}
            />
          ))}

          {/* Axis Labels + Exact Numeric Score Badges */}
          {AXES.map((axis) => {
            const labelPos = polarToCartesian(axis.angleDeg, MAX_R + 26);
            const val = Math.round(scores[axis.key] || 0);
            const anchor =
              Math.abs(labelPos.x - CX) < 12
                ? "middle"
                : labelPos.x > CX
                ? "start"
                : "end";
            const yOffset = axis.angleDeg === -90 ? -6 : axis.angleDeg > 20 && axis.angleDeg < 160 ? 6 : 0;

            return (
              <g key={`lbl_${axis.key}`}>
                <text
                  x={labelPos.x}
                  y={labelPos.y + yOffset}
                  textAnchor={anchor}
                  fill="var(--on-surface)"
                  fontSize="11.5"
                  fontWeight="700"
                >
                  {axis.label}
                </text>
                <text
                  x={labelPos.x}
                  y={labelPos.y + yOffset + 14}
                  textAnchor={anchor}
                  fill="var(--primary)"
                  fontSize="12"
                  fontWeight="800"
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                >
                  {val}分
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Bottom 5-Dimension Compact Score Strip + 5-Min Placement Test CTA */}
      <div className="grid grid-cols-5 gap-1 pt-1">
        {AXES.map((axis) => {
          const val = Math.round(scores[axis.key] || 0);
          return (
            <div
              key={`pill_${axis.key}`}
              className="rounded-lg bg-surface-lowest border border-outline-variant py-1.5 px-1 text-center"
            >
              <span className="font-mono text-[13px] font-bold text-on-surface tabular-nums block leading-tight">
                {val}
              </span>
              <span className="font-label text-[10px] font-semibold text-on-surface-variant block truncate mt-0.5">
                {axis.label.slice(0, 2)}
              </span>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onStartAssessment}
        className="w-full min-h-[42px] px-4 rounded-full bg-gradient-to-r from-primary to-tertiary text-on-primary font-headline text-[13px] font-bold shadow-sm inline-flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98] stitch-transition"
      >
        <span className="material-symbols-outlined ms-filled text-[17px]" aria-hidden="true">
          quiz
        </span>
        <span>
          {isEvaluated ? "重新进行 5 分钟 AI 定级测试" : "开始 5 分钟语言水平自测（生成专属等级）"}
        </span>
      </button>
    </div>
  );
}
