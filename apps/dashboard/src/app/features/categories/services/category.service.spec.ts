import { TestBed } from "@angular/core/testing";
import { provideHttpClient } from "@angular/common/http";
import {
  HttpTestingController,
  provideHttpClientTesting,
} from "@angular/common/http/testing";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { environment } from "../../../../environments/environment";
import {
  CategoriesResponse,
  CategoryPayload,
  CategoryResponse,
  UploadResponse,
} from "../model/category";
import { PAGE_SIZE } from "../categories.config";
import { CategoryService } from "./category.service";

const CATEGORIES_URL = `${environment.baseUrl}categories`;

const categoriesResponse: CategoriesResponse = {
  status: true,
  code: 200,
  payload: {
    data: [
      {
        id: "1",
        title: "Roses",
        description: "Red roses",
        image: "https://example.com/roses.png",
        immutable: false,
        createdAt: "2026-01-01T00:00:00Z",
        updatedAt: "2026-01-01T00:00:00Z",
        subCategories: [],
        _count: { products: 3 },
      },
    ],
    metadata: { page: 1, limit: 20, total: 1, totalPages: 1 },
  },
};

const payload: CategoryPayload = {
  title: "Roses",
  description: "Red roses",
  image: "/api/upload/temp/abc",
};

describe("CategoryService", () => {
  let service: CategoryService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CategoryService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it("should be created", () => {
    expect(service).toBeTruthy();
  });

  // GET
  it("requests the first page with default params", () => {
    let result: CategoriesResponse | undefined;
    service.getCategories().subscribe((res) => (result = res));

    const req = http.expectOne((r) => r.url === CATEGORIES_URL);
    expect(req.request.method).toBe("GET");
    expect(req.request.params.get("search")).toBe("");
    expect(req.request.params.get("page")).toBe("1");
    expect(req.request.params.get("limit")).toBe(String(PAGE_SIZE));

    req.flush(categoriesResponse);
    expect(result).toEqual(categoriesResponse);
  });

  // GET by ID
  it("requests a single category by id", () => {
    const res: CategoryResponse = {
      status: true,
      code: 200,
      payload: { category: categoriesResponse.payload.data[0] },
    };
    let result: CategoryResponse | undefined;

    service.getCategoryById("1").subscribe((r) => (result = r));

    const req = http.expectOne(`${CATEGORIES_URL}/1`);
    expect(req.request.method).toBe("GET");
    req.flush(res);
    expect(result).toEqual(res);
  });

  // POST
  it("posts the payload to the categories endpoint", () => {
    service.addCategory(payload).subscribe();

    const req = http.expectOne(CATEGORIES_URL);
    expect(req.request.method).toBe("POST");
    expect(req.request.body).toEqual(payload);
    req.flush({ status: true, code: 201, message: "created" });
  });

  // PATCH
  it("patches the category by id", () => {
    service.updateCategory(payload, "1").subscribe();

    const req = http.expectOne(`${CATEGORIES_URL}/1`);
    expect(req.request.method).toBe("PATCH");
    expect(req.request.body).toEqual(payload);
    req.flush({ status: true, code: 200, message: "updated" });
  });

  // DELETE
  it("deletes the category by id", () => {
    service.deleteCategory("1").subscribe();

    const req = http.expectOne(`${CATEGORIES_URL}/1`);
    expect(req.request.method).toBe("DELETE");
    req.flush({ status: true, code: 200, message: "deleted" });
  });
});
