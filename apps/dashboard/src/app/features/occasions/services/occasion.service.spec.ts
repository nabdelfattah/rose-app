import { TestBed } from "@angular/core/testing";
import { provideHttpClient } from "@angular/common/http";
import {
  HttpTestingController,
  provideHttpClientTesting,
} from "@angular/common/http/testing";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { environment } from "../../../../environments/environment";
import {
  OccasionPayload,
  OccasionResponse,
  OccasionsResponse,
} from "../model/occasion";
import { PAGE_SIZE } from "../occasions.config";
import { OccasionService } from "./occasion.service";

const OCCASIONS_URL = `${environment.baseUrl}occasions`;

const occasionsResponse: OccasionsResponse = {
  status: true,
  code: 200,
  payload: {
    data: [
      {
        id: "1",
        title: "Wedding",
        description: "Wedding bouquets",
        image: "https://example.com/wedding.png",
        immutable: false,
        createdAt: "2026-01-01T00:00:00Z",
        updatedAt: "2026-01-01T00:00:00Z",
      },
    ],
    metadata: { page: 1, limit: 20, total: 1, totalPages: 1 },
  },
};

const payload: OccasionPayload = {
  title: "Wedding",
  image: "/api/upload/temp/abc",
};

describe("OccasionService", () => {
  let service: OccasionService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(OccasionService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it("should be created", () => {
    expect(service).toBeTruthy();
  });

  // GET
  it("requests the first page with default params", () => {
    let result: OccasionsResponse | undefined;
    service.getOccasions().subscribe((res) => (result = res));

    const req = http.expectOne((r) => r.url === OCCASIONS_URL);
    expect(req.request.method).toBe("GET");
    expect(req.request.params.get("search")).toBe("");
    expect(req.request.params.get("page")).toBe("1");
    expect(req.request.params.get("limit")).toBe(String(PAGE_SIZE));

    req.flush(occasionsResponse);
    expect(result).toEqual(occasionsResponse);
  });

  // GET by ID
  it("requests a single occasion by id", () => {
    const res: OccasionResponse = {
      status: true,
      code: 200,
      payload: { occasion: occasionsResponse.payload.data[0] },
    };
    let result: OccasionResponse | undefined;

    service.getOccasionById("1").subscribe((r) => (result = r));

    const req = http.expectOne(`${OCCASIONS_URL}/1`);
    expect(req.request.method).toBe("GET");
    req.flush(res);
    expect(result).toEqual(res);
  });

  // POST
  it("posts the payload to the occasions endpoint", () => {
    service.addOccasion(payload).subscribe();

    const req = http.expectOne(OCCASIONS_URL);
    expect(req.request.method).toBe("POST");
    expect(req.request.body).toEqual(payload);
    req.flush({ status: true, code: 201, message: "created" });
  });

  // PATCH
  it("patches the occasion by id", () => {
    service.updateOccasion(payload, "1").subscribe();

    const req = http.expectOne(`${OCCASIONS_URL}/1`);
    expect(req.request.method).toBe("PATCH");
    expect(req.request.body).toEqual(payload);
    req.flush({ status: true, code: 200, message: "updated" });
  });

  // DELETE
  it("deletes the occasion by id", () => {
    service.deleteOccasion("1").subscribe();

    const req = http.expectOne(`${OCCASIONS_URL}/1`);
    expect(req.request.method).toBe("DELETE");
    req.flush({ status: true, code: 200, message: "deleted" });
  });
});
