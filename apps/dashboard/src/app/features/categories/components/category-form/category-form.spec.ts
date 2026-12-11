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
import { Category } from "../../model/category";
import { CategoryService } from "../../services/category.service";
import { CategoryForm } from "./category-form";

const existing: Category = {
  id: "7",
  title: "Roses",
  description: "Red roses",
  image: "https://example.com/roses.png",
  immutable: false,
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
  subCategories: [],
  _count: { products: 0 },
};

describe("CategoryForm", () => {
  let component: CategoryForm;
  let fixture: ComponentFixture<CategoryForm>;
  let navigate: ReturnType<typeof vi.spyOn>;
  let service: {
    getCategoryById: ReturnType<typeof vi.fn>;
    uploadImage: ReturnType<typeof vi.fn>;
    addCategory: ReturnType<typeof vi.fn>;
    updateCategory: ReturnType<typeof vi.fn>;
  };

  // `id` null → add page, otherwise the edit page for that id
  async function setup(id: string | null) {
    service = {
      getCategoryById: vi.fn(() =>
        of({ status: true, code: 200, payload: { category: existing } }),
      ),
      uploadImage: vi.fn(() =>
        of({ status: true, code: 201, payload: { url: "/api/upload/temp/x" } }),
      ),
      addCategory: vi.fn(() => of({})),
      updateCategory: vi.fn(() => of({})),
    };

    await TestBed.configureTestingModule({
      imports: [CategoryForm],
      providers: [
        provideRouter([]),
        provideTranslateService(),
        MessageService,
        { provide: CategoryService, useValue: service },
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
    fixture = TestBed.createComponent(CategoryForm);
    component = fixture.componentInstance;
    await fixture.whenStable();
  }

  describe("add page", () => {
    beforeEach(() => setup(null));

    it("does not load a category and requires an image", () => {
      expect(component.isEdit).toBe(false);
      expect(service.getCategoryById).not.toHaveBeenCalled();
      const image = component.fields().find((f) => f.name === "image");
      expect(image?.validators?.required).toBe(true);
    });

    it("uploads the image, creates the category and goes back to the list", () => {
      const file = new File(["x"], "rose.png", { type: "image/png" });

      component.onSubmit({ title: " Roses ", description: "Red", image: file });

      expect(service.uploadImage).toHaveBeenCalledWith(file);
      expect(service.addCategory).toHaveBeenCalledWith({
        title: "Roses",
        description: "Red",
        image: "/api/upload/temp/x",
      });
      expect(navigate).toHaveBeenCalledWith([".."], expect.anything());
      expect(component.saving()).toBe(false);
    });
  });

  describe("edit page", () => {
    beforeEach(() => setup("7"));

    it("loads the category and prefills the form", () => {
      expect(component.isEdit).toBe(true);
      expect(service.getCategoryById).toHaveBeenCalledWith("7");
      const [title, description, image] = component.fields();
      expect(title.defaultValue).toBe("Roses");
      expect(description.defaultValue).toBe("Red roses");
      expect(image.validators?.required).toBe(false);
    });
  });
});
