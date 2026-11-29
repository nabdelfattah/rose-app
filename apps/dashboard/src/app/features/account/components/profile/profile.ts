import {
  Component,
  ChangeDetectionStrategy,
  OnInit,
  inject,
  signal,
  output,
  DestroyRef,
} from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { switchMap, map } from 'rxjs';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { MessageService } from '@openng/optimus-ui/api';
import {
  LucideCamera,
  LucideTrash2,
  LucideKeyRound,
  LucideLoaderCircle,
  LucideChevronDown,
} from '@lucide/angular';
import { AccountService } from '../../account.service';
import { Session } from '../../../../core/services/session';
import { UserProfile, UpdateProfilePayload } from '../../account.model';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    TranslatePipe,
    LucideCamera,
    LucideTrash2,
    LucideKeyRound,
    LucideLoaderCircle,
    LucideChevronDown,
  ],
  templateUrl: './profile.html',
  styleUrl: './profile.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Profile implements OnInit {
  private readonly accountService = inject(AccountService);
  private readonly messageService = inject(MessageService);
  private readonly translateService = inject(TranslateService);
  private readonly session = inject(Session);
  private readonly destroyRef = inject(DestroyRef);

  readonly deleteAccountRequested = output<void>();
  readonly changePasswordRequested = output<void>();

  readonly loading = signal<boolean>(true);
  readonly saving = signal<boolean>(false);
  readonly uploading = signal<boolean>(false);
  readonly imageError = signal<boolean>(false);
  readonly profile = signal<UserProfile | null>(null);
  readonly photoUrl = signal<string | null>(null);

  readonly selectedCountryCode = signal<string>('+20');

  readonly profileForm = new FormGroup({
    firstName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    lastName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    email: new FormControl({ value: '', disabled: true }, { nonNullable: true }),
    phone: new FormControl('', { nonNullable: true }),
    gender: new FormControl({ value: '', disabled: true }, { nonNullable: true }),
  });

  ngOnInit(): void {
    this.loadProfile();
  }

  loadProfile(): void {
    this.loading.set(true);
    this.accountService
      .getProfile()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          const user = res.payload?.user ?? res.user ?? res.data ?? null;

          if (user) {
            this.profile.set(user);
            const userPhoto = user.photo || user.profilePhoto || null;
            this.photoUrl.set(userPhoto);
            this.imageError.set(false);

            const normalizedPhone = this.extractPhoneNumber(user.phone || '');

            this.profileForm.patchValue({
              firstName: user.firstName || '',
              lastName: user.lastName || '',
              email: user.email || '',
              phone: normalizedPhone,
              gender: user.gender || '',
            });
          }
          this.loading.set(false);
        },
        error: (err) => {
          this.loading.set(false);
          this.messageService.add({
            severity: 'error',
            summary: 'Error',
            detail:
              err?.error?.message ??
              this.translateService.instant('account.profile.error'),
          });
        },
      });
  }

  extractPhoneNumber(rawPhone: string): string {
    if (!rawPhone) return '';
    let cleaned = rawPhone.trim();
    if (cleaned.startsWith('+20')) {
      cleaned = cleaned.substring(3);
    } else if (cleaned.startsWith('0020')) {
      cleaned = cleaned.substring(4);
    }
    return cleaned.trim();
  }

  onImageError(): void {
    this.imageError.set(true);
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;

    const file = input.files[0];
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

    if (!allowedTypes.includes(file.type)) {
      this.messageService.add({
        severity: 'error',
        summary: 'Error',
        detail: this.translateService.instant('account.profile.photo.typeError'),
      });
      input.value = '';
      return;
    }

    const maxSize = 5 * 1024 * 1024; // 5 MB
    if (file.size > maxSize) {
      this.messageService.add({
        severity: 'error',
        summary: 'Error',
        detail: this.translateService.instant('account.profile.photo.sizeError'),
      });
      input.value = '';
      return;
    }

    this.uploading.set(true);
    this.accountService
      .uploadPhoto(file)
      .pipe(
        switchMap((res) => {
          const url = res.payload?.url ?? res.url ?? '';
          return this.accountService
            .updateProfile({ photo: url })
            .pipe(map((updateRes) => ({ uploadUrl: url, updateRes })));
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: ({ uploadUrl, updateRes }) => {
          this.uploading.set(false);
          const updatedUser =
            updateRes.payload?.user ?? updateRes.user ?? updateRes.data ?? null;
          const newPhoto = updatedUser?.photo ?? uploadUrl;

          this.photoUrl.set(newPhoto);
          this.imageError.set(false);

          if (updatedUser) {
            this.profile.set(updatedUser);
          }

          const currentSession = this.session.getUser();
          if (currentSession) {
            this.session.save({
              ...currentSession,
              profilePhoto: newPhoto,
            });
          }

          this.messageService.add({
            severity: 'success',
            summary: 'Success',
            detail: this.translateService.instant(
              'account.profile.photo.uploadSuccess'
            ),
          });
          input.value = '';
        },
        error: (err) => {
          this.uploading.set(false);
          input.value = '';
          this.messageService.add({
            severity: 'error',
            summary: 'Error',
            detail:
              err?.error?.message ??
              this.translateService.instant('account.profile.photo.uploadError'),
          });
        },
      });
  }

  saveProfile(): void {
    if (this.profileForm.invalid || this.saving()) {
      this.profileForm.markAllAsTouched();
      return;
    }

    const raw = this.profileForm.getRawValue();
    const rawNumber = raw.phone.trim();
    let fullPhone = '';
    if (rawNumber) {
      if (rawNumber.startsWith('+')) {
        fullPhone = rawNumber;
      } else {
        fullPhone = `${this.selectedCountryCode()}${rawNumber.startsWith('0') ? rawNumber.substring(1) : rawNumber}`;
      }
    }

    const payload: UpdateProfilePayload = {
      firstName: raw.firstName.trim(),
      lastName: raw.lastName.trim(),
      phone: fullPhone,
    };

    const photo = this.photoUrl();
    if (photo) {
      payload.photo = photo;
    }

    this.saving.set(true);
    this.accountService
      .updateProfile(payload)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.saving.set(false);
          const updatedUser =
            res.payload?.user ?? res.user ?? res.data ?? null;

          if (updatedUser) {
            this.profile.set(updatedUser);
            const userPhoto = updatedUser.photo || updatedUser.profilePhoto || photo;
            this.photoUrl.set(userPhoto);
          }

          const currentSession = this.session.getUser();
          if (currentSession) {
            this.session.save({
              ...currentSession,
              firstName: payload.firstName ?? currentSession.firstName,
              lastName: payload.lastName ?? currentSession.lastName,
              phone: payload.phone ?? currentSession.phone,
              profilePhoto: photo ?? currentSession.profilePhoto,
            });
          }

          this.messageService.add({
            severity: 'success',
            summary: 'Success',
            detail: this.translateService.instant('account.profile.success'),
          });
        },
        error: (err) => {
          this.saving.set(false);
          this.messageService.add({
            severity: 'error',
            summary: 'Error',
            detail:
              err?.error?.message ??
              this.translateService.instant('account.profile.error'),
          });
        },
      });
  }

  onDeleteAccountClick(): void {
    this.deleteAccountRequested.emit();
  }

  onChangePasswordClick(): void {
    this.changePasswordRequested.emit();
  }

  getInitials(): string {
    const fn = this.profile()?.firstName || '';
    const ln = this.profile()?.lastName || '';
    return ((fn[0] || '') + (ln[0] || '')).toUpperCase() || 'AD';
  }

  getGenderLabel(): string {
    const g = this.profile()?.gender;
    if (g === 'MALE') return this.translateService.instant('account.profile.male');
    if (g === 'FEMALE') return this.translateService.instant('account.profile.female');
    return g || '—';
  }
}
