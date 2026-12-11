import { ComponentFixture, TestBed } from "@angular/core/testing";
import {
  ActivatedRoute,
  convertToParamMap,
  provideRouter,
  Router,
} from "@angular/router";
import { provideTranslateService } from "@ngx-translate/core";
import { MessageService } from "@openng/optimus-ui/api";
import { of } from "rxjs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CategoryService } from "../../../categories/services/category.service";
import { OccasionService } from "../../../occasions/services/occasion.service";
import { Product } from "../../model/product";
import { ProductService } from "../../services/product.service";
import { ProductForm } from "./product-form";

const existing: Product = {
  id: "7",
  title: "Wedding Flowers",
  description: "White wedding flowers",
  rating: 0,
  ratings: 0,
  stock: 176,
  price: "440",
  discountType: "PERCENT",
  discountValue: "10",
  cover: "https://example.com/cover.png",
  gallery: '["https://example.com/1.png","https://example.com/2.png"]',
  categoryId: "c1",
  subCategoryId: null,
  immutable: false,
  deletedAt: null,
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
  occasions: [{ id: "x", productId: "7", occasionId: "o1" }],
};

const list = (items: { id: string; title: string }[]) =>
  of({ payload: { data: items, metadata: {} } });

describe("ProductForm", () => {
  let component: ProductForm;
  let fixture: ComponentFixture<ProductForm>;
  let navigate: ReturnType<typeof vi.spyOn>;
  let service: {
    getProductById: ReturnType<typeof vi.fn>;
    uploadImage: ReturnType<typeof vi.fn>;
    addProduct: ReturnType<typeof vi.fn>;
    updateProduct: ReturnType<typeof vi.fn>;
  };

  // `id` null → add page, otherwise the edit page for that id
  async function setup(id: string | null) {
    let upload = 0;
    service = {
      getProductById: vi.fn(() =>
        of({ status: true, code: 200, payload: { product: existing } }),
      ),
      // every upload gets its own temp URL: /api/upload/temp/1, /2, ...
      uploadImage: vi.fn(() =>
        of({
          status: true,
          code: 201,
          payload: { url: `/api/upload/temp/${++upload}` },
        }),
      ),
      addProduct: vi.fn(() => of({})),
      updateProduct: vi.fn(() => of({})),
    };

    await TestBed.configureTestingModule({
      imports: [ProductForm],
      providers: [
        provideRouter([]),
        provideTranslateService(),
        MessageService,
        { provide: ProductService, useValue: service },
        {
          provide: CategoryService,
          useValue: {
            getCategories: vi.fn(() => list([{ id: "c1", title: "Roses" }])),
          },
        },
        {
          provide: OccasionService,
          useValue: {
            getOccasions: vi.fn(() => list([{ id: "o1", title: "Wedding" }])),
          },
        },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { paramMap: convertToParamMap(id ? { id } : {}) },
          },
        },
      ],
    }).compileComponents();

    navigate = vi
      .spyOn(TestBed.inject(Router), "navigate")
      .mockResolvedValue(true);
    fixture = TestBed.createComponent(ProductForm);
    component = fixture.componentInstance;
    await fixture.whenStable();
  }

  const field = (name: string) =>
    component.fields().find((f) => f.name === name);

  describe("add page", () => {
    beforeEach(() => setup(null));

    it("does not load a product, fills the selects and requires the images", () => {
      expect(component.isEdit).toBe(false);
      expect(service.getProductById).not.toHaveBeenCalled();
      expect(field("categoryId")?.options).toEqual([
        { label: "Roses", value: "c1" },
      ]);
      expect(field("occasionId")?.options).toEqual([
        { label: "Wedding", value: "o1" },
      ]);
      expect(field("cover")?.validators?.required).toBe(true);
      expect(field("gallery")?.validators?.required).toBe(true);
    });

    it("calculates the price after discount", () => {
      const compute = field("priceAfterDiscount")!.compute!;

      expect(compute({ price: 440, discount: 50 })).toBe(390);
      expect(compute({ price: 440, discount: null })).toBe(440);
      expect(compute({ price: 40, discount: 50 })).toBe(0); // never below 0
      expect(compute({ price: null, discount: 5 })).toBeNull();
    });
  });

  describe("edit page", () => {
    beforeEach(() => setup("7"));

    it("loads the product and prefills the form", () => {
      expect(component.isEdit).toBe(true);
      expect(service.getProductById).toHaveBeenCalledWith("7");
      expect(field("title")?.defaultValue).toBe("Wedding Flowers");
      expect(field("price")?.defaultValue).toBe(440);
      expect(field("discount")?.defaultValue).toBe(44); // 10% of 440 as an amount
      expect(field("categoryId")?.defaultValue).toBe("c1");
      expect(field("occasionId")?.defaultValue).toBe("o1");
      expect(field("cover")?.validators?.required).toBe(false);
      expect(component.gallery()).toEqual([
        "https://example.com/1.png",
        "https://example.com/2.png",
      ]);
    });
  });
});
