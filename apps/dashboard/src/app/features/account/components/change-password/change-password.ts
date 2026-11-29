import {
  Component,
  ChangeDetectionStrategy,
  inject,
  signal,
  output,
  DestroyRef,
} from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { MessageService } from '@openng/optimus-ui/api';
import {
  LucideEye,
  LucideEyeOff,
  LucideLoaderCircle,
  LucideArrowLeft,
} from '@lucide/angular';
import { AccountService } from '../../account.service';
import { ChangePasswordPayload } from '../../account.model';
import { passwordMatchValidator } from '../../account.validators';

@Component({
  selector: 'app-change-password',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    TranslatePipe,
    LucideEye,
    LucideEyeOff,
    LucideLoaderCircle,
    LucideArrowLeft,
  ],
  templateUrl: './change-password.html',
  styleUrl: './change-password.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChangePassword {
  private readonly accountService = inject(AccountService);
  private readonly messageService = inject(MessageService);
  private readonly translateService = inject(TranslateService);
  private readonly destroyRef = inject(DestroyRef);

  readonly backRequested = output<void>();

  readonly submitting = signal<boolean>(false);
  readonly showCurrentPassword = signal<boolean>(false);
  readonly showNewPassword = signal<boolean>(false);
  readonly showConfirmPassword = signal<boolean>(false);

  readonly passwordForm = new FormGroup(
    {
      currentPassword: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
      newPassword: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.minLength(6)],
      }),
      confirmPassword: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
    },
    { validators: passwordMatchValidator }
  );

  get currentPasswordCtrl(): AbstractControl {
    return this.passwordForm.controls.currentPassword;
  }
  get newPasswordCtrl(): AbstractControl {
    return this.passwordForm.controls.newPassword;
  }
  get confirmPasswordCtrl(): AbstractControl {
    return this.passwordForm.controls.confirmPassword;
  }

  toggleCurrentPassword(): void {
    this.showCurrentPassword.update((v) => !v);
  }

  toggleNewPassword(): void {
    this.showNewPassword.update((v) => !v);
  }

  toggleConfirmPassword(): void {
    this.showConfirmPassword.update((v) => !v);
  }

  onBack(): void {
    this.backRequested.emit();
  }

  onSubmit(): void {
    if (this.passwordForm.invalid || this.submitting()) {
      this.passwordForm.markAllAsTouched();
      return;
    }

    const raw = this.passwordForm.getRawValue();
    const payload: ChangePasswordPayload = {
      currentPassword: raw.currentPassword,
      newPassword: raw.newPassword,
      confirmPassword: raw.confirmPassword,
    };

    this.submitting.set(true);
    this.accountService
      .changePassword(payload)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.submitting.set(false);
          this.messageService.add({
            severity: 'success',
            summary: 'Success',
            detail:
              res?.message ??
              this.translateService.instant('account.password.success'),
          });
          this.passwordForm.reset();
        },
        error: (err) => {
          this.submitting.set(false);
          this.messageService.add({
            severity: 'error',
            summary: 'Error',
            detail:
              err?.error?.message ??
              this.translateService.instant('account.password.error'),
          });
        },
      });
  }
}
