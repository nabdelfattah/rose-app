import { Component, input } from "@angular/core";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { provideTranslateService } from "@ngx-translate/core";
import { ChartModule } from "@openng/optimus-ui/chart";
import { of } from "rxjs";
import { Overview } from "./overview";
import { StatisticeService } from "./services/statistice.service";
import { StatisticsResponse } from "./models/statistics";

// jsdom has no canvas, so replace Optimus' p-chart with an empty stub
@Component({ selector: "p-chart", template: "" })
class ChartStub {
  readonly type = input<string>();
  readonly data = input<unknown>();
  readonly options = input<unknown>();
  readonly ariaLabel = input<string>();
}

const mockResponse: StatisticsResponse = {
  status: true,
  code: 200,
  payload: {
    summary: {
      totalProducts: 120,
      totalOrders: 748,
      totalCategories: 8,
      totalRevenue: 90000,
      currency: "EGP",
    },
    categories: [{ id: "c1", title: "Roses", productCount: 40 }],
    orderStatus: {
      completed: { count: 216, percent: 29 },
      inProgress: { count: 513, percent: 69 },
      canceled: { count: 19, percent: 2 },
      totalOrders: 748,
    },
    revenue: {
      period: "monthly",
      points: [
        { period: "2026-01", label: "Jan", revenue: 4350 },
        { period: "2026-02", label: "Feb", revenue: 3800 },
      ],
    },
    topSellingProducts: [
      { productId: "p1", title: "Red Rose", unitPrice: 50, totalSales: 300 },
    ],
    lowStockProducts: [{ id: "p2", title: "Tulip", stock: 3 }],
  },
};

describe("Overview", () => {
  let component: Overview;
  let fixture: ComponentFixture<Overview>;
  const statService = { getStat: vi.fn() };

  beforeEach(async () => {
    statService.getStat.mockReset().mockReturnValue(of(mockResponse));

    await TestBed.configureTestingModule({
      imports: [Overview],
      providers: [
        // no loader => translations return the keys
        provideTranslateService(),
        { provide: StatisticeService, useValue: statService },
      ],
    })
      .overrideComponent(Overview, {
        remove: { imports: [ChartModule] },
        add: { imports: [ChartStub] },
      })
      .compileComponents();

    fixture = TestBed.createComponent(Overview);
    component = fixture.componentInstance;
    fixture.detectChanges(); // runs ngOnInit
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });

  it("should load the monthly statistics on start", () => {
    expect(statService.getStat).toHaveBeenCalledWith("monthly");
    expect(component.totals().totalProducts).toBe(120);
    expect(component.categories().length).toBe(1);
    expect(component.topSelling()[0].title).toBe("Red Rose");
    expect(component.lowStock()[0].stock).toBe(3);
  });

  it("should show zeros before the API responds", () => {
    component.data.set(null);
    expect(component.totals().totalProducts).toBe(0);
    expect(component.orderLegend().map((row) => row.count)).toEqual([0, 0, 0]);
    expect(component.revenueChartData().labels).toEqual([]);
  });

  it("should show the order counts and percents from the API", () => {
    expect(
      component.orderLegend().map((row) => [row.key, row.count, row.percent]),
    ).toEqual([
      ["completed", 216, 29],
      ["in-progress", 513, 69],
      ["canceled", 19, 2],
    ]);
    expect(component.ordersChartData().datasets[0].data).toEqual([
      216, 513, 19,
    ]);
  });

  it("should use the API revenue points in the line chart", () => {
    const chart = component.revenueChartData();
    expect(chart.labels).toEqual(["Jan", "Feb"]);
    expect(chart.datasets[0].data).toEqual([4350, 3800]);
  });

  it("should load the week data when switching to last week", () => {
    component.setRevenuePeriod("last-week");
    expect(component.revenuePeriod()).toBe("last-week");
    expect(statService.getStat).toHaveBeenLastCalledWith("week");
  });
});
