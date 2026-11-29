import {
  Component,
  ChangeDetectionStrategy,
  input,
  output,
} from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { LucideTriangleAlert, LucideLoaderCircle } from '@lucide/angular';

@Component({
  selector: 'app-delete-modal',
  standalone: true,
  imports: [TranslatePipe, LucideTriangleAlert, LucideLoaderCircle],
  templateUrl: './delete-modal.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeleteModal {
  readonly deleting = input<boolean>(false);
  readonly cancelled = output<void>();
  readonly confirmed = output<void>();

  onCancel(): void {
    this.cancelled.emit();
  }

  onConfirm(): void {
    this.confirmed.emit();
  }
}
