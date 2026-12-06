import { ChangeDetectionStrategy, Component, input, output } from "@angular/core";
import { RouterLink } from "@angular/router";
import { TranslatePipe } from "@ngx-translate/core";
import { LucidePlus, LucideSearch } from "@lucide/angular";
import { Button } from "@rose-app/ui";

@Component({
  selector: "app-toolbar",
  imports: [TranslatePipe, LucidePlus, LucideSearch, Button, RouterLink],
  templateUrl: "./toolbar.html",
  styleUrl: "./toolbar.css",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Toolbar {
  readonly title = input.required<string>();
  readonly addLabel = input.required<string>();
  // Route of the "add" page, resolved relative to the parent page's route
  readonly addLink = input.required<string | unknown[]>();
  readonly searchPlaceholder = input("dashboard.table.search-placeholder");

  // Raw value on every keystroke (not debounced); emits "" when the box is cleared
  readonly searchTerms = output<string>();

  onSearchInput(event: Event): void {
    this.searchTerms.emit((event.target as HTMLInputElement).value);
  }
}
