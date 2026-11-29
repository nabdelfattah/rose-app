import { Component, computed, inject, signal } from "@angular/core";
import { DecimalPipe } from "@angular/common";
import { TranslatePipe, TranslateService } from "@ngx-translate/core";
import {
  LucideCircleDollarSign,
  LucideClipboardList,
  LucidePackage,
  LucideReceiptText,
} from "@lucide/angular";
import {
  takeUntilDestroyed,
  toObservable,
  toSignal,
} from "@angular/core/rxjs-interop";
import { catchError, EMPTY, map, of, switchMap } from "rxjs";
import { ChartModule } from "@openng/optimus-ui/chart";
import type { ChartData, ChartOptions, ScriptableContext } from "chart.js";
import { ThemeService } from "@rose-app/ui";
import { StatisticeService } from "./services/statistice.service";
import {
  Payload,
  Point,
  RevenuePeriodParam,
  Summary,
} from "./models/statistics";

type OrderStatusKey = "completed" | "in-progress" | "canceled";

interface OrderStatusStat {
  key: OrderStatusKey;
  count: number;
}

interface RevenuePoint {
  /** Translation key of the x-axis label (or the raw API label if it can't be mapped) */
  label: string;
  value: number;
}

/** Tabs of the revenue chart (their names are also translation keys). */
type RevenuePeriod = "monthly" | "last-week";

/** Tab => `revenuePeriod` query param of the statistics API. */
const REVENUE_API_PERIOD: Record<RevenuePeriod, RevenuePeriodParam> = {
  monthly: "monthly",
  "last-week": "week",
};

// Products with a quantity at or below this are highlighted in red.
const CRITICAL_STOCK = 5;

/** Shown until the API responds, so the template never reads from `undefined`. */
const EMPTY_SUMMARY: Summary = {
  totalProducts: 0,
  totalOrders: 0,
  totalCategories: 0,
  totalRevenue: 0,
  currency: "EGP",
};

/** Tailwind classes per status: `dot` for the legend, `stroke` for the donut arc. */
const ORDER_STATUS_COLORS: Record<
  OrderStatusKey,
  { dot: string; stroke: string }
> = {
  completed: { dot: "bg-emerald-500", stroke: "stroke-emerald-500" },
  "in-progress": { dot: "bg-blue-500", stroke: "stroke-blue-500" },
  canceled: { dot: "bg-red-600", stroke: "stroke-red-600" },
};

/** Row background + title weight for the top 3 sellers (gold, silver, bronze), then the rest. */
const RANK_ROW_CLASSES = [
  "bg-linear-to-r rtl:bg-linear-to-l from-yellow-500/25 to-yellow-500/10 font-semibold",
  "bg-linear-to-r rtl:bg-linear-to-l from-zinc-500/25 to-zinc-500/10 font-medium",
  "bg-linear-to-r rtl:bg-linear-to-l from-yellow-800/25 to-yellow-800/10 font-medium",
];
const DEFAULT_ROW_CLASS = "bg-zinc-100 font-normal";

/** Draw order around the donut (clockwise), starting so "completed" ends near the top-right. */
const DONUT_ORDER: OrderStatusKey[] = ["completed", "canceled", "in-progress"];

// Donut geometry (SVG user units, viewBox 0 0 100 100)
const DONUT_RADIUS = 37.5;
const DONUT_STROKE = 25;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;

// x-axis translation keys (dashboard.overview.periods.*)
const MONTH_KEYS = [
  "jan", "feb", "mar", "apr", "may", "jun",
  "jul", "aug", "sep", "oct", "nov", "dec",
];
// Indexed like Date.getUTCDay() (0 = Sunday)
const DAY_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

/** Theme colors the canvas needs (fallbacks = light theme, also used in tests/SSR). */
const CHART_COLOR_VARS = {
  line: ["--color-maroon-600", "#a6252a"],
  grid: ["--color-zinc-200", "#e4e4e7"],
  text: ["--color-zinc-800", "#27272a"],
} as const;

@Component({
  selector: "app-overview",
  imports: [
    DecimalPipe,
    TranslatePipe,
    ChartModule,
    LucidePackage,
    LucideReceiptText,
    LucideClipboardList,
    LucideCircleDollarSign,
  ],
  templateUrl: "./overview.html",
  styleUrl: "./overview.css",
})
export class Overview {
  private readonly statService = inject(StatisticeService);
  private readonly translate = inject(TranslateService);
  private readonly theme = inject(ThemeService);

  readonly revenuePeriods: RevenuePeriod[] = ["monthly", "last-week"];
  readonly revenuePeriod = signal<RevenuePeriod>("monthly");

  /** Latest API payload, plus the revenue period it was requested with. */
  private readonly stats = signal<{
    payload: Payload;
    period: RevenuePeriod;
  } | null>(null);
  readonly data = computed(() => this.stats()?.payload ?? null);

  constructor() {
    // (Re)load whenever the revenue tab changes; switchMap drops a slower, outdated response.
    toObservable(this.revenuePeriod)
      .pipe(
        switchMap((period) =>
          this.statService.getStat(REVENUE_API_PERIOD[period]).pipe(
            map((res) => ({ payload: res.payload, period })),
            // errorInterceptor already shows a toast; keep the stream alive for the next tab
            catchError(() => EMPTY),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((stats) => this.stats.set(stats));
  }

  // /////////////////////////////////////////////////
  // Top section
  // /////////////////////////////////////////////////
  readonly totals = computed(() => this.data()?.summary ?? EMPTY_SUMMARY);

  readonly categories = computed(() => this.data()?.categories ?? []);

  // /////////////////////////////////////////////////
  // Charts
  // /////////////////////////////////////////////////
  readonly orderStatuses = computed<OrderStatusStat[]>(() => {
    const status = this.data()?.orderStatus;
    return [
      { key: "completed", count: status?.completed?.count ?? 0 },
      { key: "in-progress", count: status?.inProgress?.count ?? 0 },
      { key: "canceled", count: status?.canceled?.count ?? 0 },
    ];
  });

  readonly criticalStock = CRITICAL_STOCK;

  /* ---------------------------------- Orders donut ---------------------------------- */

  private readonly ordersTotal = computed(() =>
    this.orderStatuses().reduce((sum, s) => sum + s.count, 0),
  );

  /** Legend rows, in the order they come from the data. */
  readonly orderLegend = computed(() =>
    this.orderStatuses().map((s) => ({
      ...s,
      dotClass: ORDER_STATUS_COLORS[s.key].dot,
      percent: this.percentOf(s.count),
    })),
  );

  readonly donutRadius = DONUT_RADIUS;
  readonly donutStroke = DONUT_STROKE;

  /** Arc segments + badge positions (in % of the donut box). */
  readonly donutSegments = computed(() => {
    const byKey = new Map(this.orderStatuses().map((s) => [s.key, s.count]));
    const total = this.ordersTotal() || 1;
    const completedShare = (byKey.get("completed") ?? 0) / total;
    // Start so the "completed" segment ends at -30° (top-right), as in the design.
    let startDeg = -30 - completedShare * 360;

    return DONUT_ORDER.map((key) => {
      const count = byKey.get(key) ?? 0;
      const share = count / total;
      const sweep = share * 360;
      const midRad = ((startDeg + sweep / 2) * Math.PI) / 180;
      const segment = {
        key,
        strokeClass: ORDER_STATUS_COLORS[key].stroke,
        percent: Math.round(share * 100),
        dashArray: `${share * DONUT_CIRCUMFERENCE} ${DONUT_CIRCUMFERENCE}`,
        rotate: startDeg,
        // Badges sit on the outer edge of the ring
        badgeX: 50 + 47 * Math.cos(midRad),
        badgeY: 50 + 47 * Math.sin(midRad),
      };
      startDeg += sweep;
      return segment;
    }).filter((s) => s.percent > 0);
  });

  /* ------------------------------ Revenue line chart ------------------------------ */

  readonly revenuePoints = computed<RevenuePoint[]>(() => {
    const stats = this.stats();
    if (!stats) return [];
    return (stats.payload.revenue?.points ?? []).map((p) => ({
      // label with the period the data was requested for (the tab may already have changed)
      label: pointLabelKey(p, stats.period),
      value: p.revenue ?? 0,
    }));
  });

  /** Translated x-axis labels; `stream` re-emits on language change and once translations load. */
  private readonly revenueLabels = toSignal(
    toObservable(computed(() => this.revenuePoints().map((p) => p.label))).pipe(
      switchMap((keys) =>
        keys.length
          ? this.translate
              .stream(keys)
              .pipe(map((t: Record<string, string>) => keys.map((k) => t[k] ?? k)))
          : of<string[]>([]),
      ),
    ),
    { initialValue: [] as string[] },
  );

  private readonly currencyLabel = toSignal(
    this.translate.stream("dashboard.overview.egp"),
    { initialValue: "EGP" },
  );

  /** Canvas can't use Tailwind classes, so read the theme's CSS variables (again on theme toggle). */
  private readonly chartColors = computed(() => {
    this.theme.isDark(); // dependency: dark mode swaps the variables
    return {
      line: cssVar(...CHART_COLOR_VARS.line),
      grid: cssVar(...CHART_COLOR_VARS.grid),
      text: cssVar(...CHART_COLOR_VARS.text),
    };
  });

  readonly revenueChartData = computed<ChartData<"line">>(() => {
    const { line } = this.chartColors();
    return {
      labels: this.revenueLabels(),
      datasets: [
        {
          data: this.revenuePoints().map((p) => p.value),
          borderColor: line,
          borderWidth: 1.5,
          tension: 0.4, // smooth curve
          fill: "origin",
          backgroundColor: (ctx) => verticalGradient(ctx, line),
          pointRadius: 0,
          pointHoverRadius: 5,
          pointHoverBackgroundColor: line,
          pointHoverBorderColor: withAlpha(line, 0.2),
          pointHoverBorderWidth: 6,
        },
      ],
    };
  });

  readonly revenueChartOptions = computed<ChartOptions<"line">>(() => {
    const { line, grid, text } = this.chartColors();
    const currency = this.currencyLabel();
    const tickFont = { size: 10, weight: "bold" as const };
    return {
      maintainAspectRatio: false, // fill the card's height
      interaction: { mode: "index", intersect: false }, // tooltip anywhere in a column
      plugins: {
        legend: { display: false },
        tooltip: {
          displayColors: false,
          backgroundColor: line,
          callbacks: {
            label: (ctx) =>
              `${(ctx.parsed.y ?? 0).toLocaleString("en-US")} ${currency}`,
          },
        },
      },
      scales: {
        x: {
          grid: { color: grid },
          border: { display: false },
          ticks: { color: text, font: tickFont },
        },
        y: {
          beginAtZero: true,
          grid: { display: false },
          border: { display: false },
          ticks: { color: text, font: tickFont, maxTicksLimit: 6 },
        },
      },
    };
  });

  rankRowClass(index: number): string {
    return RANK_ROW_CLASSES[index] ?? DEFAULT_ROW_CLASS;
  }

  setRevenuePeriod(period: RevenuePeriod): void {
    this.revenuePeriod.set(period);
  }

  private percentOf(count: number): number {
    const total = this.ordersTotal();
    return total ? Math.round((count / total) * 100) : 0;
  }

  // /////////////////////////////////////////////////
  // Bottom section
  // /////////////////////////////////////////////////
  readonly topSelling = computed(() => this.data()?.topSellingProducts ?? []);

  readonly lowStock = computed(() => this.data()?.lowStockProducts ?? []);
}

/**
 * Translation key for a revenue point's x-axis label.
 * Accepts labels like "Jan", "January", "Jan 2026", "Mon", "Monday", or falls back to
 * parsing `period` as a date ("2026-01", "2026-11-23"). Unknown formats are shown as-is.
 */
function pointLabelKey(point: Point, period: RevenuePeriod): string {
  const keys = period === "monthly" ? MONTH_KEYS : DAY_KEYS;

  const fromLabel = (point.label ?? "").trim().slice(0, 3).toLowerCase();
  if (keys.includes(fromLabel)) return `dashboard.overview.periods.${fromLabel}`;

  const date = new Date(point.period);
  if (!Number.isNaN(date.getTime())) {
    const key =
      period === "monthly"
        ? MONTH_KEYS[date.getUTCMonth()]
        : DAY_KEYS[date.getUTCDay()];
    return `dashboard.overview.periods.${key}`;
  }

  return point.label ?? "";
}

/** Value of a CSS variable on <html> (fallback outside the browser or if it's missing). */
function cssVar(name: string, fallback: string): string {
  if (typeof document === "undefined") return fallback;
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
  return value || fallback;
}

/** "#a6252a" + 0.2 => "rgba(166, 37, 42, 0.2)"; non-hex colors are returned unchanged. */
function withAlpha(color: string, alpha: number): string {
  const hex = color.replace("#", "");
  const full =
    hex.length === 3 ? [...hex].map((c) => c + c).join("") : hex.slice(0, 6);
  if (!/^[0-9a-f]{6}$/i.test(full)) return color;
  const n = parseInt(full, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

/** Area fill under the line: the line color fading from 45% to 2% opacity, top to bottom. */
function verticalGradient(
  ctx: ScriptableContext<"line">,
  color: string,
): CanvasGradient | string {
  const { chart } = ctx;
  const area = chart.chartArea;
  if (!area) return "transparent"; // first pass, before the chart is laid out
  const gradient = chart.ctx.createLinearGradient(0, area.top, 0, area.bottom);
  gradient.addColorStop(0, withAlpha(color, 0.45));
  gradient.addColorStop(1, withAlpha(color, 0.02));
  return gradient;
}
