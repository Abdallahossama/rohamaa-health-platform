"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { ChartConfig } from "@/components/ui/chart";

interface DataPoint {
  name: string;
  value: number;
}

interface GradientAreaChartProps {
  data: DataPoint[];
  title: string;
  description?: string;
  config: ChartConfig;
}

const DOT_COLORS = [
  "#6366f1", "#8b5cf6", "#ec4899", "#f43f5e", "#f97316",
  "#eab308", "#22c55e", "#14b8a6", "#06b6d4", "#3b82f6",
  "#a855f7", "#d946ef",
];

function CustomDot(props: any) {
  const { cx, cy, index } = props;
  const color = DOT_COLORS[index % DOT_COLORS.length];
  return (
    <circle
      cx={cx}
      cy={cy}
      r={5}
      fill={color}
      stroke="#fff"
      strokeWidth={2}
    />
  );
}

function CustomActiveDot(props: any) {
  const { cx, cy, index } = props;
  const color = DOT_COLORS[index % DOT_COLORS.length];
  return (
    <circle
      cx={cx}
      cy={cy}
      r={7}
      fill={color}
      stroke="#fff"
      strokeWidth={2.5}
      style={{ filter: `drop-shadow(0 0 6px ${color})` }}
    />
  );
}

export function GradientAreaChart({
  data,
  title,
  description,
  config,
}: GradientAreaChartProps) {
  const firstColor =
    (Object.values(config)[0] as any)?.color || "#6366f1";

  const maxValue = data.length > 0 ? Math.max(...data.map((d) => d.value)) : 0;
  const avg = data.length > 0
    ? Math.round(data.reduce((s, d) => s + d.value, 0) / data.length)
    : 0;

  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-2">
        <CardTitle className="text-right">{title}</CardTitle>
        {description && (
          <CardDescription className="text-right">{description}</CardDescription>
        )}
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <div className="flex items-center justify-center h-[300px] text-muted-foreground text-sm">
            لا توجد بيانات متاحة
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart
              data={data}
              margin={{ top: 10, right: 20, left: 10, bottom: 60 }}
            >
              <defs>
                <linearGradient id="gradientFillVibrant" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6366f1" stopOpacity={0.55} />
                  <stop offset="40%" stopColor="#8b5cf6" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#ec4899" stopOpacity={0.04} />
                </linearGradient>
                <linearGradient id="strokeGradient" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#6366f1" />
                  <stop offset="50%" stopColor="#8b5cf6" />
                  <stop offset="100%" stopColor="#ec4899" />
                </linearGradient>
              </defs>

              <CartesianGrid
                strokeDasharray="3 3"
                stroke="hsl(var(--border))"
                opacity={0.5}
              />

              {avg > 0 && (
                <ReferenceLine
                  y={avg}
                  stroke="#f59e0b"
                  strokeDasharray="5 3"
                  strokeWidth={1.5}
                  label={{
                    value: `متوسط: ${avg}`,
                    position: "insideTopRight",
                    fontSize: 11,
                    fill: "#f59e0b",
                  }}
                />
              )}

              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                angle={-35}
                textAnchor="end"
                interval={0}
                allowDataOverflow={false}
                padding={{ left: 15, right: 10 }}
              />
              <YAxis
                tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                allowDecimals={false}
              />

              <Tooltip
                contentStyle={{
                  background: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "10px",
                  fontSize: 13,
                  boxShadow: "0 4px 20px rgba(99,102,241,0.15)",
                }}
                formatter={(value: number) => [value, "الحملات"]}
                cursor={{ stroke: "#6366f1", strokeWidth: 1, strokeDasharray: "4 2" }}
              />

              <Area
                type="monotone"
                dataKey="value"
                stroke="url(#strokeGradient)"
                strokeWidth={2.5}
                fill="url(#gradientFillVibrant)"
                dot={<CustomDot />}
                activeDot={<CustomActiveDot />}
                isAnimationActive={true}
                animationDuration={900}
                animationEasing="ease-out"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}

        {data.length > 0 && (
          <div className="flex justify-around mt-3 text-xs text-muted-foreground border-t pt-3">
            <span>
              أعلى قيمة:{" "}
              <span className="font-semibold text-foreground">{maxValue}</span>
            </span>
            <span>
              المتوسط:{" "}
              <span className="font-semibold text-foreground">{avg}</span>
            </span>
            <span>
              الأشهر:{" "}
              <span className="font-semibold text-foreground">{data.length}</span>
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
