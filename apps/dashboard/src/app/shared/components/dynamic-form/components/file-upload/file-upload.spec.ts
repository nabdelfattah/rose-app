import { ComponentFixture, TestBed } from "@angular/core/testing";
import { FormControl } from "@angular/forms";
import { FileUpload } from "./file-upload";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("FileUpload", () => {
  let component: FileUpload;
  let fixture: ComponentFixture<FileUpload>;
  let control: FormControl;

  let createObjectURLMock: ReturnType<typeof vi.fn>;
  let revokeObjectURLMock: ReturnType<typeof vi.fn>;

  // Create test files
  const createFile = (name: string, type: string, size = 1024): File => {
    return new File([new Uint8Array(size)], name, { type });
  };

  // Trigger file change event
  const triggerFileChange = (files: File[]): HTMLInputElement => {
    const inputElement = document.createElement("input");

    Object.defineProperty(inputElement, "files", {
      configurable: true,
      value: files,
    });

    const event = {
      target: inputElement,
    } as unknown as Event;

    component.onFileChange(event);

    return inputElement;
  };

  const setMultiple = (multiple: boolean) => {
    fixture.componentRef.setInput("fileConfig", { multiple });
    fixture.detectChanges();
  };

  beforeEach(async () => {
    createObjectURLMock = vi.fn((file: File) => `blob:${file.name}`);

    revokeObjectURLMock = vi.fn();

    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      writable: true,
      value: createObjectURLMock,
    });

    Object.defineProperty(URL, "revokeObjectURL", {
      configurable: true,
      writable: true,
      value: revokeObjectURLMock,
    });

    await TestBed.configureTestingModule({
      imports: [FileUpload],
    })
      .overrideComponent(FileUpload, {
        set: { template: "" },
      })
      .compileComponents();

    fixture = TestBed.createComponent(FileUpload);
    component = fixture.componentInstance;

    control = new FormControl(null);

    fixture.componentRef.setInput("label", "Upload Image");
    fixture.componentRef.setInput("id", "image");
    fixture.componentRef.setInput("control", control);

    fixture.detectChanges();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("Component Creation", () => {
    it("should create", () => {
      expect(component).toBeTruthy();
    });

    it("should initialize selectedFiles as an empty array", () => {
      expect(component.selectedFiles()).toEqual([]);
    });

    it("should initialize imagePreviews as an empty array", () => {
      expect(component.imagePreviews()).toEqual([]);
    });

    it("should initialize errorMessage as null", () => {
      expect(component.errorMessage()).toBeNull();
    });

    it("should initialize submitted as false", () => {
      expect(component.submitted()).toBe(false);
    });

    it("should initialize fileConfig with an empty object", () => {
      expect(component.fileConfig()).toEqual({});
    });

    it("should have the correct accepted formats", () => {
      expect(component.acceptedFormats).toEqual([
        "image/jpeg",
        "image/png",
        "image/webp",
      ]);
    });

    it("should have a maximum image size of 2MB", () => {
      expect(component.imageMaxSize).toBe(2 * 1024 * 1024);
    });
  });

  // Valid Files
  describe("Valid File Upload", () => {
    it.each([
      ["JPEG", "image/jpeg"],
      ["PNG", "image/png"],
      ["WebP", "image/webp"],
    ])("should accept %s images", (_, type) => {
      const file = createFile("image", type);

      triggerFileChange([file]);

      expect(component.selectedFiles()).toEqual([file]);
      expect(component.errorMessage()).toBeNull();
    });

    it("should upload a single image", () => {
      const file = createFile("photo.png", "image/png");

      triggerFileChange([file]);

      expect(component.selectedFiles()).toEqual([file]);
      expect(component.imagePreviews()).toEqual(["blob:photo.png"]);
      expect(control.value).toBe(file);
    });

    it("should create an object URL for the uploaded image", () => {
      const file = createFile("photo.png", "image/png");

      triggerFileChange([file]);

      expect(createObjectURLMock).toHaveBeenCalledWith(file);
      expect(createObjectURLMock).toHaveBeenCalledTimes(1);
    });

    it("should mark the control as touched after upload", () => {
      const file = createFile("photo.png", "image/png");

      triggerFileChange([file]);

      expect(control.touched).toBe(true);
    });

    it("should clear the input value after successful upload", () => {
      const file = createFile("photo.png", "image/png");

      const inputElement = triggerFileChange([file]);

      expect(inputElement.value).toBe("");
    });

    it("should clear the error message after successful upload", () => {
      component.errorMessage.set("Previous error");

      const file = createFile("photo.png", "image/png");

      triggerFileChange([file]);

      expect(component.errorMessage()).toBeNull();
    });

    it("should accept images with exactly 2MB size", () => {
      const file = createFile("photo.png", "image/png", 2 * 1024 * 1024);

      triggerFileChange([file]);

      expect(component.selectedFiles()).toEqual([file]);
      expect(component.errorMessage()).toBeNull();
    });
  });

  // Invalid Files
  describe("Invalid File Type", () => {
    it("should reject unsupported image formats", () => {
      const file = createFile("document.pdf", "application/pdf");

      const inputElement = triggerFileChange([file]);

      expect(component.errorMessage()).toBe("dashboard.form.invalid-format");

      expect(component.selectedFiles()).toEqual([]);
      expect(control.value).toBeNull();
      expect(inputElement.value).toBe("");
    });

    it("should reject the upload if at least one file has an invalid type", () => {
      const validFile = createFile("photo.png", "image/png");
      const invalidFile = createFile("document.pdf", "application/pdf");

      triggerFileChange([validFile, invalidFile]);

      expect(component.errorMessage()).toBe("dashboard.form.invalid-format");

      expect(component.selectedFiles()).toEqual([]);
    });

    it("should not create previews for invalid files", () => {
      const file = createFile("document.pdf", "application/pdf");

      triggerFileChange([file]);

      expect(createObjectURLMock).not.toHaveBeenCalled();
      expect(component.imagePreviews()).toEqual([]);
    });
  });

  // Invalide File Size
  describe("Invalid File Size", () => {
    it("should reject images larger than 2MB", () => {
      const file = createFile("large.png", "image/png", 2 * 1024 * 1024 + 1);

      const inputElement = triggerFileChange([file]);

      expect(component.errorMessage()).toBe("dashboard.form.max-size");

      expect(component.selectedFiles()).toEqual([]);
      expect(control.value).toBeNull();
      expect(inputElement.value).toBe("");
    });

    it("should reject the upload if at least one file exceeds the size limit", () => {
      const validFile = createFile("photo.png", "image/png");

      const largeFile = createFile("large.png", "image/png", 3 * 1024 * 1024);

      triggerFileChange([validFile, largeFile]);

      expect(component.errorMessage()).toBe("dashboard.form.max-size");

      expect(component.selectedFiles()).toEqual([]);
    });

    it("should not create previews for oversized files", () => {
      const file = createFile("large.png", "image/png", 3 * 1024 * 1024);

      triggerFileChange([file]);

      expect(createObjectURLMock).not.toHaveBeenCalled();
      expect(component.imagePreviews()).toEqual([]);
    });
  });

  // Empty File
  describe("Empty File Selection", () => {
    it("should do nothing when no files are selected", () => {
      component.errorMessage.set("Previous error");

      triggerFileChange([]);

      expect(component.selectedFiles()).toEqual([]);
      expect(component.imagePreviews()).toEqual([]);
      expect(component.errorMessage()).toBe("Previous error");
      expect(control.value).toBeNull();
    });
  });

  // Multiple Files
  describe("Multiple File Upload", () => {
    beforeEach(() => {
      setMultiple(true);
    });

    it("should upload multiple images", () => {
      const file1 = createFile("photo1.png", "image/png");
      const file2 = createFile("photo2.jpg", "image/jpeg");

      triggerFileChange([file1, file2]);

      expect(component.selectedFiles()).toEqual([file1, file2]);

      expect(component.imagePreviews()).toEqual([
        "blob:photo1.png",
        "blob:photo2.jpg",
      ]);
    });

    it("should store multiple files in the FormControl", () => {
      const file1 = createFile("photo1.png", "image/png");
      const file2 = createFile("photo2.png", "image/png");

      triggerFileChange([file1, file2]);

      expect(control.value).toEqual([file1, file2]);
    });

    it("should append new files to previously selected files", () => {
      const file1 = createFile("photo1.png", "image/png");
      const file2 = createFile("photo2.png", "image/png");

      triggerFileChange([file1]);
      triggerFileChange([file2]);

      expect(component.selectedFiles()).toEqual([file1, file2]);

      expect(component.imagePreviews()).toEqual([
        "blob:photo1.png",
        "blob:photo2.png",
      ]);

      expect(control.value).toEqual([file1, file2]);
    });

    it("should create object URLs for all uploaded files", () => {
      const file1 = createFile("photo1.png", "image/png");
      const file2 = createFile("photo2.png", "image/png");

      triggerFileChange([file1, file2]);

      expect(createObjectURLMock).toHaveBeenCalledTimes(2);
    });

    it("should keep previously selected files when an invalid file is uploaded", () => {
      const validFile = createFile("photo.png", "image/png");
      const invalidFile = createFile("document.pdf", "application/pdf");

      triggerFileChange([validFile]);
      triggerFileChange([invalidFile]);

      expect(component.selectedFiles()).toEqual([validFile]);
      expect(control.value).toEqual([validFile]);
      expect(component.errorMessage()).toBe("dashboard.form.invalid-format");
    });
  });

  // Single File
  describe("Single File Upload", () => {
    it("should replace the previously selected image", () => {
      const file1 = createFile("photo1.png", "image/png");
      const file2 = createFile("photo2.png", "image/png");

      triggerFileChange([file1]);
      triggerFileChange([file2]);

      expect(component.selectedFiles()).toEqual([file2]);
      expect(component.imagePreviews()).toEqual(["blob:photo2.png"]);

      expect(control.value).toBe(file2);
    });

    it("should revoke previous preview URLs when replacing an image", () => {
      const file1 = createFile("photo1.png", "image/png");
      const file2 = createFile("photo2.png", "image/png");

      triggerFileChange([file1]);
      triggerFileChange([file2]);

      expect(revokeObjectURLMock).toHaveBeenCalledWith("blob:photo1.png");
    });
  });

  // Remove File
  describe("removeFile", () => {
    beforeEach(() => {
      setMultiple(true);
    });

    it("should remove the selected file by index", () => {
      const file1 = createFile("photo1.png", "image/png");
      const file2 = createFile("photo2.png", "image/png");

      triggerFileChange([file1, file2]);

      component.removeFile(0);

      expect(component.selectedFiles()).toEqual([file2]);
      expect(component.imagePreviews()).toEqual(["blob:photo2.png"]);
    });

    it("should update the FormControl after removing a file", () => {
      const file1 = createFile("photo1.png", "image/png");
      const file2 = createFile("photo2.png", "image/png");

      triggerFileChange([file1, file2]);

      component.removeFile(0);

      expect(control.value).toEqual([file2]);
    });

    it("should revoke the removed file preview URL", () => {
      const file = createFile("photo.png", "image/png");

      triggerFileChange([file]);

      component.removeFile(0);

      expect(revokeObjectURLMock).toHaveBeenCalledWith("blob:photo.png");
    });

    it("should mark the control as touched after removing a file", () => {
      const file = createFile("photo.png", "image/png");

      triggerFileChange([file]);
      control.markAsUntouched();

      component.removeFile(0);

      expect(control.touched).toBe(true);
    });

    it("should clear the error message after removing a file", () => {
      const file = createFile("photo.png", "image/png");

      triggerFileChange([file]);

      component.errorMessage.set("Previous error");

      component.removeFile(0);

      expect(component.errorMessage()).toBeNull();
    });

    it("should set an empty array when all multiple files are removed", () => {
      const file = createFile("photo.png", "image/png");

      triggerFileChange([file]);

      component.removeFile(0);

      expect(component.selectedFiles()).toEqual([]);
      expect(component.imagePreviews()).toEqual([]);
      expect(control.value).toEqual([]);
    });
  });

  // Single File Removal
  describe("Single File Removal", () => {
    it("should set FormControl value to null after removing the image", () => {
      const file = createFile("photo.png", "image/png");

      triggerFileChange([file]);

      component.removeFile(0);

      expect(control.value).toBeNull();
    });

    it("should clear selectedFiles and imagePreviews after removal", () => {
      const file = createFile("photo.png", "image/png");

      triggerFileChange([file]);

      component.removeFile(0);

      expect(component.selectedFiles()).toEqual([]);
      expect(component.imagePreviews()).toEqual([]);
    });
  });
});
