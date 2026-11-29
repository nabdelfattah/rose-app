import {
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from "@angular/core";
import { DecimalPipe } from "@angular/common";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { TranslatePipe, TranslateService } from "@ngx-translate/core";
import {
  LucideCircleDollarSign,
  LucideClipboardList,
  LucidePackage,
  LucideReceiptText,
} from "@lucide/angular";
import { ChartModule } from "@openng/optimus-ui/chart";
import type { ChartData, ChartOptions } from "chart.js";
import { StatisticeService } from "./services/statistice.service";
import { Payload } from "./models/statistics";

// Revenue tabs (their names are also translation keys)
type RevenuePeriod = "monthly" | "last-week";

// Top 3 sellers get a gold / silver / bronze row, the rest a gray one
const RANK_ROW_CLASSES = [
  "bg-linear-to-r rtl:bg-linear-to-l from-yellow-500/25 to-yellow-500/10 font-semibold",
  "bg-linear-to-r rtl:bg-linear-to-l from-zinc-500/25 to-zinc-500/10 font-medium",
  "bg-linear-to-r rtl:bg-linear-to-l from-yellow-800/25 to-yellow-800/10 font-medium",
];
const DEFAULT_ROW_CLASS = "bg-zinc-100 font-normal";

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
export class Overview implements OnInit {
  private readonly statService = inject(StatisticeService);
  private readonly translate = inject(TranslateService);
  private readonly destroyRef = inject(DestroyRef);

  // The whole API response (null until it arrives)
  readonly data = signal<Payload | null>(null);

  readonly revenuePeriods: RevenuePeriod[] = ["monthly", "last-week"];
  readonly revenuePeriod = signal<RevenuePeriod>("monthly");

  // Products with stock at or below this are shown in red
  readonly criticalStock = 5;

  ngOnInit() {
    this.loadStatistics();
  }

  // Revenue tab clicked => load the statistics again for that period
  setRevenuePeriod(period: RevenuePeriod) {
    this.revenuePeriod.set(period);
    this.loadStatistics();
  }

  private loadStatistics() {
    // the API calls the last-week period "week"
    const apiPeriod = this.revenuePeriod() === "monthly" ? "monthly" : "week";

    this.statService
      .getStat(apiPeriod)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => this.data.set(res.payload),
        error: () => {
          // nothing to do: the error interceptor already shows a toast
        },
      });
  }

  // /////////////////////////////////////////////////
  // Top section
  // /////////////////////////////////////////////////
  readonly totals = computed(
    () =>
      this.data()?.summary ?? {
        totalProducts: 0,
        totalOrders: 0,
        totalCategories: 0,
        totalRevenue: 0,
      },
  );

  readonly categories = computed(() => this.data()?.categories ?? []);

  // /////////////////////////////////////////////////
  // Orders status (doughnut chart + legend)
  // /////////////////////////////////////////////////

  // One row per status, with the count and percent
  readonly orderLegend = computed(() => {
    const status = this.data()?.orderStatus;
    return [
      {
        key: "completed",
        color: "#00bc7d",
        dotClass: "bg-emerald-500",
        count: status?.completed.count ?? 0,
        percent: status?.completed.percent ?? 0,
      },
      {
        key: "in-progress",
        color: "#2b7fff",
        dotClass: "bg-blue-500",
        count: status?.inProgress.count ?? 0,
        percent: status?.inProgress.percent ?? 0,
      },
      {
        key: "canceled",
        color: "#dc2626",
        dotClass: "bg-red-600",
        count: status?.canceled.count ?? 0,
        percent: status?.canceled.percent ?? 0,
      },
    ];
  });

  readonly ordersChartData = computed<ChartData<"doughnut">>(() => {
    const rows = this.orderLegend();
    return {
      labels: rows.map((row) =>
        this.translate.instant(`dashboard.overview.status.${row.key}`),
      ),
      datasets: [
        {
          data: rows.map((row) => row.count),
          backgroundColor: rows.map((row) => row.color),
        },
      ],
    };
  });

  readonly ordersChartOptions: ChartOptions<"doughnut"> = {
    maintainAspectRatio: false,
    plugins: { legend: { display: false } }, // I show my own legend next to the chart
  };

  // /////////////////////////////////////////////////
  // Revenue (line chart)
  // /////////////////////////////////////////////////

  // x = the point labels from the API, y = the revenue of each point
  readonly revenueChartData = computed<ChartData<"line">>(() => {
    const points = this.data()?.revenue.points ?? [];
    return {
      labels: points.map((point) => point.label),
      datasets: [
        {
          data: points.map((point) => point.revenue),
          borderColor: "#a6252a",
          backgroundColor: "rgba(166, 37, 42, 0.15)",
          fill: true, // fill the area under the line
          tension: 0.4, // smooth line
        },
      ],
    };
  });

  readonly revenueChartOptions: ChartOptions<"line"> = {
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: { y: { beginAtZero: true } },
  };

  // /////////////////////////////////////////////////
  // Bottom section
  // /////////////////////////////////////////////////
  readonly topSelling = computed(() => this.data()?.topSellingProducts ?? []);

  readonly lowStock = computed(() => this.data()?.lowStockProducts ?? []);

  rankRowClass(index: number): string {
    return RANK_ROW_CLASSES[index] ?? DEFAULT_ROW_CLASS;
  }
}
