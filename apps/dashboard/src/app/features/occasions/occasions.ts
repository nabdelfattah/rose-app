import {
  Component,
  computed,
  DestroyRef,
  inject,
  linkedSignal,
  signal,
} from "@angular/core";
import {
  rxResource,
  takeUntilDestroyed,
  toSignal,
} from "@angular/core/rxjs-interop";
import { ActivatedRoute, Router } from "@angular/router";
import { TranslatePipe, TranslateService } from "@ngx-translate/core";
import { MessageService } from "@openng/optimus-ui/api";
import { DialogModule } from "@openng/optimus-ui/dialog";
import { Button } from "@rose-app/ui";
import {
  debounceTime,
  distinctUntilChanged,
  finalize,
  map,
  Subject,
} from "rxjs";
import { Toolbar } from "../../shared/components/toolbar/toolbar";
import { DynamicTable } from "../../shared/components/dynamic-table/dynamic-table";
import {
  OCCASION_ACTIONS,
  OCCASION_COLUMNS,
  PAGE_SIZE,
  SEARCH_DEBOUNCE_MS,
} from "./occasions.config";
import { Occasion } from "./model/occasion";
import { OccasionService } from "./services/occasion.service";

@Component({
  selector: "app-occasions",
  imports: [Toolbar, DynamicTable, DialogModule, Button, TranslatePipe],
  templateUrl: "./occasions.html",
  styleUrl: "./occasions.css",
})
export class Occasions {
  private readonly occasionService = inject(OccasionService);
  private readonly messageService = inject(MessageService);
  private readonly translate = inject(TranslateService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  readonly columns = OCCASION_COLUMNS;
  readonly actions = OCCASION_ACTIONS;
  readonly pageSize = PAGE_SIZE;

  private readonly searchInput = new Subject<string>();

  // implement debounce technique
  readonly searchTerm = toSignal(
    this.searchInput.pipe(
      map((term) => term.trim()),
      debounceTime(SEARCH_DEBOUNCE_MS),
      distinctUntilChanged(),
    ),
    { initialValue: "" },
  );

  // Goes back to page 1 whenever the search term changes
  readonly page = linkedSignal({
    source: this.searchTerm,
    computation: () => 1,
  });

  // NEW SHORT SYNTAX (instead of long traditional subscribtion)
  // it also has the same effect of switchMap
  readonly occasions = rxResource({
    params: () => ({ search: this.searchTerm(), page: this.page() }), // what the request depend on
    stream: ({ params }) =>
      this.occasionService.getOccasions(params.search, params.page),
  });

  readonly rows = computed(() =>
    this.occasions.hasValue() ? this.occasions.value().payload.data : [],
  );
  readonly metadata = computed(() =>
    this.occasions.hasValue() ? this.occasions.value().payload.metadata : null,
  );

  readonly occasionToDelete = signal<Occasion | null>(null);
  readonly isDeleting = signal(false);

  onSearch(term: string): void {
    this.searchInput.next(term);
  }

  onPageChange(page: number): void {
    this.page.set(page);
  }

  onEdit(occasion: Occasion): void {
    this.router.navigate([occasion.id, "edit"], { relativeTo: this.route });
  }

  confirmDelete(): void {
    const occasion = this.occasionToDelete();
    if (!occasion) return;

    this.isDeleting.set(true);
    this.occasionService
      .deleteOccasion(occasion.id)
      .pipe(
        finalize(() => this.isDeleting.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => {
        this.occasionToDelete.set(null);
        this.showSuccess("dashboard.occasions.messages.deleted");
        this.refreshAfterDelete();
      });
  }

  // If the deleted row was the only one on its page, go back a page, else, reload
  private refreshAfterDelete(): void {
    if (this.rows().length === 1 && this.page() > 1) {
      this.page.update((page) => page - 1);
    } else {
      this.occasions.reload();
    }
  }

  private showSuccess(messageKey: string): void {
    this.messageService.add({
      severity: "success",
      summary: this.translate.instant("dashboard.occasions.messages.success"),
      detail: this.translate.instant(messageKey),
    });
  }
}
