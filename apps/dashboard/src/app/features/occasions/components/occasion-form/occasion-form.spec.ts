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
import { Occasion } from "../../model/occasion";
import { OccasionService } from "../../services/occasion.service";
import { OccasionForm } from "./occasion-form";

const existing: Occasion = {
  id: "7",
  title: "Wedding",
  description: "Wedding bouquets",
  image: "https://example.com/wedding.png",
  immutable: false,
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
};

describe("OccasionForm", () => {
  let component: OccasionForm;
  let fixture: ComponentFixture<OccasionForm>;
  let navigate: ReturnType<typeof vi.spyOn>;
  let service: {
    getOccasionById: ReturnType<typeof vi.fn>;
    uploadImage: ReturnType<typeof vi.fn>;
    addOccasion: ReturnType<typeof vi.fn>;
    updateOccasion: ReturnType<typeof vi.fn>;
  };

  // `id` null → add page, otherwise the edit page for that id
  async function setup(id: string | null) {
    service = {
      getOccasionById: vi.fn(() =>
        of({ status: true, code: 200, payload: { occasion: existing } }),
      ),
      uploadImage: vi.fn(() =>
        of({ status: true, code: 201, payload: { url: "/api/upload/temp/x" } }),
      ),
      addOccasion: vi.fn(() => of({})),
      updateOccasion: vi.fn(() => of({})),
    };

    await TestBed.configureTestingModule({
      imports: [OccasionForm],
      providers: [
        provideRouter([]),
        provideTranslateService(),
        MessageService,
        { provide: OccasionService, useValue: service },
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
    fixture = TestBed.createComponent(OccasionForm);
    component = fixture.componentInstance;
    await fixture.whenStable();
  }

  describe("add page", () => {
    beforeEach(() => setup(null));

    it("does not load an occasion and requires an image", () => {
      expect(component.isEdit).toBe(false);
      expect(service.getOccasionById).not.toHaveBeenCalled();
      const image = component.fields().find((f) => f.name === "image");
      expect(image?.validators?.required).toBe(true);
    });

    it("uploads the image, creates the occasion and goes back to the list", () => {
      const file = new File(["x"], "wedding.png", { type: "image/png" });

      component.onSubmit({ title: " Wedding ", image: file });

      expect(service.uploadImage).toHaveBeenCalledWith(file);
      expect(service.addOccasion).toHaveBeenCalledWith({
        title: "Wedding",
        image: "/api/upload/temp/x",
      });
      expect(navigate).toHaveBeenCalledWith([".."], expect.anything());
      expect(component.saving()).toBe(false);
    });
  });

  describe("edit page", () => {
    beforeEach(() => setup("7"));

    it("loads the occasion and prefills the form", () => {
      expect(component.isEdit).toBe(true);
      expect(service.getOccasionById).toHaveBeenCalledWith("7");
      const [title, image] = component.fields();
      expect(title.defaultValue).toBe("Wedding");
      expect(image.validators?.required).toBe(false);
    });

    it("keeps the current image when no new file is picked", () => {
      component.onSubmit({ title: "Wedding & Anniversary", image: null });

      expect(service.uploadImage).not.toHaveBeenCalled();
      expect(service.updateOccasion).toHaveBeenCalledWith(
        { title: "Wedding & Anniversary" },
        "7",
      );
      expect(navigate).toHaveBeenCalledWith(["../.."], expect.anything());
    });
  });
});
