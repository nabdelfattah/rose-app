import {
  Component,
  ChangeDetectionStrategy,
  inject,
  signal,
  DestroyRef,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { MessageService } from '@openng/optimus-ui/api';
import { Session } from '../../core/services/session';
import { AccountService } from './account.service';
import { Profile } from './components/profile/profile';
import { ChangePassword } from './components/change-password/change-password';
import { DeleteModal } from './components/delete-modal/delete-modal';

@Component({
  selector: 'app-account',
  standalone: true,
  imports: [
    TranslatePipe,
    Profile,
    ChangePassword,
    DeleteModal,
  ],
  providers: [AccountService, MessageService],
  templateUrl: './account.html',
  styleUrl: './account.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Account {
  private readonly session = inject(Session);
  private readonly accountService = inject(AccountService);
  private readonly translateService = inject(TranslateService);
  private readonly messageService = inject(MessageService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly currentView = signal<'profile' | 'password'>('profile');
  readonly showDeleteModal = signal<boolean>(false);
  readonly deleting = signal<boolean>(false);

  showPasswordView(): void {
    this.currentView.set('password');
  }

  showProfileView(): void {
    this.currentView.set('profile');
  }

  onDeleteAccountRequested(): void {
    this.showDeleteModal.set(true);
  }

  onDeleteCancelled(): void {
    this.showDeleteModal.set(false);
  }

  onDeleteConfirmed(): void {
    this.deleting.set(true);
    this.accountService
      .deleteAccount()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.deleting.set(false);
          this.showDeleteModal.set(false);
          this.messageService.add({
            severity: 'success',
            summary: 'Success',
            detail: this.translateService.instant('account.deleteModal.success'),
          });
          this.session.clear();
          this.router.navigateByUrl('/login');
        },
        error: (err) => {
          this.deleting.set(false);
          this.messageService.add({
            severity: 'error',
            summary: 'Error',
            detail:
              err?.error?.message ??
              this.translateService.instant('account.deleteModal.error'),
          });
        },
      });
  }
}
