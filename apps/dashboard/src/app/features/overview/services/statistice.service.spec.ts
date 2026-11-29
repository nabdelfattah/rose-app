import { TestBed } from "@angular/core/testing";
import { provideHttpClient } from "@angular/common/http";
import {
  HttpTestingController,
  provideHttpClientTesting,
} from "@angular/common/http/testing";
import { StatisticeService } from "./statistice.service";
import { StatisticsResponse } from "../models/statistics";
import { environment } from "../../../../environments/environment";

const STATISTICS_URL = `${environment.baseUrl}admin/statistics`;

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
    categories: [],
    orderStatus: {
      completed: { count: 216, percent: 29 },
      inProgress: { count: 513, percent: 69 },
      canceled: { count: 19, percent: 2 },
      totalOrders: 748,
    },
    revenue: { period: "monthly", points: [] },
    topSellingProducts: [],
    lowStockProducts: [],
  },
};

describe("StatisticeService", () => {
  let service: StatisticeService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      // fake backend: requests are captured by HttpTestingController instead of being sent
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(StatisticeService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    // fails the test if a request was made that the test didn't expect
    httpMock.verify();
  });

  it("should be created", () => {
    expect(service).toBeTruthy();
  });

  it("should GET the statistics with the monthly period by default", () => {
    service.getStat().subscribe();

    const req = httpMock.expectOne(
      (r) =>
        r.url === STATISTICS_URL && r.params.get("revenuePeriod") === "monthly",
    );
    expect(req.request.method).toBe("GET");
    req.flush(mockResponse);
  });
});
