import { Component, computed, DestroyRef, inject, signal } from "@angular/core";
import { rxResource, takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { TranslatePipe, TranslateService } from "@ngx-translate/core";
import { LucideArrowLeft, LucideLoaderCircle } from "@lucide/angular";
import { MessageService } from "@openng/optimus-ui/api";
import { finalize, map, Observable, of, switchMap } from "rxjs";
import { DynamicForm } from "../../../../shared/components/dynamic-form/dynamic-form";
import { DynamicField } from "../../../../shared/components/dynamic-form/model/dynamic-field.interface";
import { Category, CategoryPayload } from "../../model/category";
import { CategoryService } from "../../services/category.service";

// Add page (`categories/add`) and edit page (`categories/:id/edit`) in one component:
// the presence of the `id` route param decides the mode
@Component({
  selector: "app-category-form",
  imports: [
    DynamicForm,
    TranslatePipe,
    RouterLink,
    LucideArrowLeft,
    LucideLoaderCircle,
  ],
  templateUrl: "./category-form.html",
  styleUrl: "./category-form.css",
})
export class CategoryForm {
  private readonly categoryService = inject(CategoryService);
  private readonly messageService = inject(MessageService);
  private readonly translate = inject(TranslateService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  readonly id = this.route.snapshot.paramMap.get("id");
  readonly isEdit = this.id !== null;
  // Link back to the list, relative to this page's route
  readonly backLink = this.isEdit ? "../.." : "..";

  // Loads the category being edited; stays idle on the add page
  readonly category = rxResource({
    params: () => this.id ?? undefined,
    stream: ({ params: id }) =>
      this.categoryService
        .getCategoryById(id)
        .pipe(map((res) => res.payload.category)),
  });

  readonly saving = signal(false);

  readonly fields = computed(() =>
    this.buildFields(
      this.category.hasValue() ? this.category.value() : undefined,
    ),
  );

  // Upload the image first (if picked), then save the category with its URL
  onSubmit(value: Record<string, unknown>): void {
    if (this.saving()) return;
    this.saving.set(true);

    this.uploadImage(value["image"])
      .pipe(
        switchMap((image) => this.save(this.toPayload(value, image))),
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.onSaved());
  }

  // uploads the file, and returns the its URL as an Observable (or undefined if no valid file is provided).
  private uploadImage(file: unknown): Observable<string | undefined> {
    if (!(file instanceof File)) return of(undefined);

    return this.categoryService
      .uploadImage(file)
      .pipe(map((res) => res.payload.url));
  }

  // converts the form values into a CategoryPayload object
  private toPayload(
    value: Record<string, unknown>,
    image?: string,
  ): CategoryPayload {
    return {
      title: String(value["title"] ?? "").trim(),
      description: String(value["description"] ?? "").trim(),
      ...(image ? { image } : {}),
    };
  }

  // send the API request
  private save(payload: CategoryPayload) {
    return this.id
      ? this.categoryService.updateCategory(payload, this.id)
      : this.categoryService.addCategory(payload);
  }

  // displays a success toast message (added or updated), then navigates the user back to the previous page
  private onSaved(): void {
    this.messageService.add({
      severity: "success",
      summary: this.translate.instant("dashboard.categories.messages.success"),
      detail: this.translate.instant(
        this.isEdit
          ? "dashboard.categories.messages.updated"
          : "dashboard.categories.messages.added",
      ),
    });
    this.router.navigate([this.backLink], { relativeTo: this.route });
  }

  private buildFields(category?: Category): DynamicField[] {
    return [
      {
        name: "title",
        id: "title",
        type: "text",
        label: "dashboard.form.categories.name",
        defaultValue: category?.title, // On the edit page the form is prefilled
        validators: { required: true },
      },
      {
        name: "description",
        id: "description",
        type: "textarea",
        label: "dashboard.form.categories.description",
        defaultValue: category?.description,
        rows: 3,
      },
      {
        name: "image",
        id: "image",
        type: "file",
        label: "dashboard.form.categories.category-image",
        helperText: this.isEdit
          ? "dashboard.form.categories.keep-image"
          : "dashboard.form.products.helper-text",
        fileConfig: { multiple: false }, // only one image at once
        validators: { required: !this.isEdit }, // on the edit page a new image is optional
      },
    ];
  }
}
