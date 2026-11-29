import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { provideTranslateService } from '@ngx-translate/core';
import { MessageService } from '@openng/optimus-ui/api';
import { ChangePassword } from './change-password';
import { AccountService } from '../../account.service';

describe('ChangePassword', () => {
  let component: ChangePassword;
  let fixture: ComponentFixture<ChangePassword>;
  let mockAccountService: {
    changePassword: ReturnType<typeof vi.fn>;
  };
  let mockMessageService: {
    add: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    mockAccountService = {
      changePassword: vi.fn().mockReturnValue(of({ status: true, message: 'Password changed' })),
    };
    mockMessageService = {
      add: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [ChangePassword],
      providers: [
        provideTranslateService(),
        { provide: AccountService, useValue: mockAccountService },
        { provide: MessageService, useValue: mockMessageService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ChangePassword);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('form should be invalid when empty', () => {
    expect(component.passwordForm.valid).toBe(false);
  });

  it('should validate required fields', () => {
    component.onSubmit();
    expect(component.currentPasswordCtrl.invalid).toBe(true);
    expect(component.newPasswordCtrl.invalid).toBe(true);
    expect(component.confirmPasswordCtrl.invalid).toBe(true);
    expect(mockAccountService.changePassword).not.toHaveBeenCalled();
  });

  it('should validate minimum length of new password', () => {
    component.newPasswordCtrl.setValue('12345');
    expect(component.newPasswordCtrl.hasError('minlength')).toBe(true);
    component.newPasswordCtrl.setValue('123456');
    expect(component.newPasswordCtrl.hasError('minlength')).toBe(false);
  });

  it('should validate password mismatch', () => {
    component.currentPasswordCtrl.setValue('oldPassword123');
    component.newPasswordCtrl.setValue('newPassword123');
    component.confirmPasswordCtrl.setValue('different123');
    expect(component.passwordForm.hasError('passwordMismatch')).toBe(true);
  });

  it('should correctly toggle visibility of password fields with reversed icon state', () => {
    // When password is HIDDEN (showCurrentPassword = false):
    // input type = password, Eye icon shown
    expect(component.showCurrentPassword()).toBe(false);
    expect(component.showNewPassword()).toBe(false);
    expect(component.showConfirmPassword()).toBe(false);

    // Clicking reveals password (showCurrentPassword = true):
    // input type = text, EyeOff icon shown
    component.toggleCurrentPassword();
    expect(component.showCurrentPassword()).toBe(true);

    component.toggleNewPassword();
    expect(component.showNewPassword()).toBe(true);

    component.toggleConfirmPassword();
    expect(component.showConfirmPassword()).toBe(true);
  });

  it('should emit backRequested when cancel/back clicked', () => {
    const spy = vi.spyOn(component.backRequested, 'emit');
    component.onBack();
    expect(spy).toHaveBeenCalled();
  });

  it('should call changePassword with correct payload when valid', async () => {
    component.currentPasswordCtrl.setValue('oldPass123');
    component.newPasswordCtrl.setValue('newPass123');
    component.confirmPasswordCtrl.setValue('newPass123');

    expect(component.passwordForm.valid).toBe(true);

    component.onSubmit();
    expect(mockAccountService.changePassword).toHaveBeenCalledWith({
      currentPassword: 'oldPass123',
      newPassword: 'newPass123',
      confirmPassword: 'newPass123',
    });
    await fixture.whenStable();
    expect(mockMessageService.add).toHaveBeenCalledWith(
      expect.objectContaining({ severity: 'success' })
    );
  });

  it('should handle change password error', async () => {
    mockAccountService.changePassword.mockReturnValue(
      throwError(() => ({ error: { message: 'Invalid current password' } }))
    );

    component.currentPasswordCtrl.setValue('wrongPass');
    component.newPasswordCtrl.setValue('newPass123');
    component.confirmPasswordCtrl.setValue('newPass123');

    component.onSubmit();
    await fixture.whenStable();
    expect(mockMessageService.add).toHaveBeenCalledWith(
      expect.objectContaining({ severity: 'error' })
    );
  });
});
