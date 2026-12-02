import { Component, input, signal } from "@angular/core";
import { FormControl, Validators } from "@angular/forms";
import { DynamicFileConfig } from "../../model/dynamic-field.interface";
import { LucideTrash, LucideUpload } from "@lucide/angular";
import { TranslatePipe } from "@ngx-translate/core";

@Component({
  selector: "app-file-upload",
  imports: [LucideUpload, LucideTrash, TranslatePipe],
  templateUrl: "./file-upload.html",
  styleUrl: "./file-upload.css",
})
export class FileUpload {
  label = input.required<string>();
  id = input.required<string>();
  control = input.required<FormControl>();
  fileConfig = input<DynamicFileConfig>({});
  helperText = input<string>();

  acceptedFormats = ["image/jpeg", "image/png", "image/webp"];
  imageMaxSize = 2 * 1024 * 1024;
  readonly Validators = Validators;
  selectedFiles = signal<File[]>([]);
  imagePreviews = signal<string[]>([]);
  errorMessage = signal<string | null>(null);
  submitted = input(false);

  onFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    const config = this.fileConfig();

    if (!files.length) return;

    // Invalid Type Case
    const invalidType = files.some(
      (file) => !this.acceptedFormats.includes(file.type),
    );

    if (invalidType) {
      this.errorMessage.set("dashboard.form.invalid-format");
      input.value = "";
      return;
    }

    // Invalid Size Case
    const invalidSize = files.some((file) => file.size > this.imageMaxSize);

    if (invalidSize) {
      this.errorMessage.set("dashboard.form.max-size");
      input.value = "";
      return;
    }

    // Selected Image
    const selected = config.multiple
      ? [...this.selectedFiles(), ...files]
      : files.slice(0, 1);

    if (!config.multiple) {
      this.clearPreviews();
    }

    const newPreviews = files.map((file) => URL.createObjectURL(file));

    this.selectedFiles.set(selected);
    this.imagePreviews.set(
      config.multiple ? [...this.imagePreviews(), ...newPreviews] : newPreviews,
    );

    this.control().setValue(config.multiple ? selected : (selected[0] ?? null));

    this.control().markAsTouched();
    this.errorMessage.set(null);
    input.value = "";
  }

  removeFile(index: number): void {
    const updatedFiles = this.selectedFiles().filter((_, i) => i !== index);

    const updatedPreviews = this.imagePreviews().filter((_, i) => i !== index);

    URL.revokeObjectURL(this.imagePreviews()[index]);

    this.selectedFiles.set(updatedFiles);
    this.imagePreviews.set(updatedPreviews);

    const config = this.fileConfig();

    this.control().setValue(
      config.multiple ? updatedFiles : (updatedFiles[0] ?? null),
    );

    this.control().markAsTouched();
    this.errorMessage.set(null);
  }

  private clearPreviews(): void {
    this.imagePreviews().forEach((url) => URL.revokeObjectURL(url));
    this.imagePreviews.set([]);
  }
}
