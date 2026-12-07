import { Component, computed, DestroyRef, inject, signal } from "@angular/core";
import { rxResource, takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { TranslatePipe, TranslateService } from "@ngx-translate/core";
import { LucideArrowLeft, LucideLoaderCircle } from "@lucide/angular";
import { MessageService } from "@openng/optimus-ui/api";
import { finalize, map, Observable, of, switchMap } from "rxjs";
import { DynamicForm } from "../../../../shared/components/dynamic-form/dynamic-form";
import { DynamicField } from "../../../../shared/components/dynamic-form/model/dynamic-field.interface";
import { Occasion, OccasionPayload } from "../../model/occasion";
import { OccasionService } from "../../services/occasion.service";

// Add page (`occasions/add`) and edit page (`occasions/:id/edit`) in one component:
// the presence of the `id` route param decides the mode
@Component({
  selector: "app-occasion-form",
  imports: [
    DynamicForm,
    TranslatePipe,
    RouterLink,
    LucideArrowLeft,
    LucideLoaderCircle,
  ],
  templateUrl: "./occasion-form.html",
  styleUrl: "./occasion-form.css",
})
export class OccasionForm {
  private readonly occasionService = inject(OccasionService);
  private readonly messageService = inject(MessageService);
  private readonly translate = inject(TranslateService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  readonly id = this.route.snapshot.paramMap.get("id");
  readonly isEdit = this.id !== null;
  // Link back to the list, relative to this page's route
  readonly backLink = this.isEdit ? "../.." : "..";

  // Loads the occasion being edited; stays idle on the add page
  readonly occasion = rxResource({
    params: () => this.id ?? undefined,
    stream: ({ params: id }) =>
      this.occasionService
        .getOccasionById(id)
        .pipe(map((res) => res.payload.occasion)),
  });

  readonly saving = signal(false);

  readonly fields = computed(() =>
    this.buildFields(
      this.occasion.hasValue() ? this.occasion.value() : undefined,
    ),
  );

  // Upload the image first (if picked), then save the occasion with its URL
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

    return this.occasionService
      .uploadImage(file)
      .pipe(map((res) => res.payload.url));
  }

  // converts the form values into an OccasionPayload object
  private toPayload(
    value: Record<string, unknown>,
    image?: string,
  ): OccasionPayload {
    return {
      title: String(value["title"] ?? "").trim(),
      ...(image ? { image } : {}),
    };
  }

  // send the API request
  private save(payload: OccasionPayload) {
    return this.id
      ? this.occasionService.updateOccasion(payload, this.id)
      : this.occasionService.addOccasion(payload);
  }

  // displays a success toast message (added or updated), then navigates the user back to the previous page
  private onSaved(): void {
    this.messageService.add({
      severity: "success",
      summary: this.translate.instant("dashboard.occasions.messages.success"),
      detail: this.translate.instant(
        this.isEdit
          ? "dashboard.occasions.messages.updated"
          : "dashboard.occasions.messages.added",
      ),
    });
    this.router.navigate([this.backLink], { relativeTo: this.route });
  }

  private buildFields(occasion?: Occasion): DynamicField[] {
    return [
      {
        name: "title",
        id: "title",
        type: "text",
        label: "dashboard.form.occasions.name",
        placeholder: "dashboard.form.occasions.enter-name",
        defaultValue: occasion?.title, // On the edit page the form is prefilled
        validators: { required: true },
      },
      {
        name: "image",
        id: "image",
        type: "file",
        label: "dashboard.form.occasions.occasion-image",
        helperText: this.isEdit
          ? "dashboard.form.occasions.keep-image"
          : "dashboard.form.products.helper-text",
        fileConfig: { multiple: false }, // only one image at once
        validators: { required: !this.isEdit }, // on the edit page a new image is optional
      },
    ];
  }
}
