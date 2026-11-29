import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { Profile } from './profile';
import { AccountService } from '../../account.service';
import { Session } from '../../../../core/services/session';
import { MessageService } from '@openng/optimus-ui/api';
import { provideTranslateService } from '@ngx-translate/core';
import { ProfileResponse } from '../../account.model';

const mockProfileResponse: ProfileResponse = {
  status: true,
  code: 200,
  payload: {
    user: {
      id: '1',
      username: 'adrian',
      email: 'adrian@rose.com',
      phone: '+201012345678',
      firstName: 'Adrian',
      lastName: 'User',
      gender: 'MALE',
      photo: 'https://example.com/avatar.jpg',
      emailVerified: true,
      phoneVerified: true,
      role: 'ADMIN',
    },
  },
};

function buildProviders(overrides: Partial<AccountService> = {}) {
  const accountService = {
    getProfile: vi.fn().mockReturnValue(of(mockProfileResponse)),
    updateProfile: vi.fn().mockReturnValue(of(mockProfileResponse)),
    uploadPhoto: vi
      .fn()
      .mockReturnValue(of({ status: true, code: 200, payload: { url: 'http://img.url/photo.jpg' } })),
    ...overrides,
  } as unknown as AccountService;

  const session = {
    getUser: vi.fn().mockReturnValue({ token: 'tok', profilePhoto: null }),
    save: vi.fn(),
    clear: vi.fn(),
    hasToken: vi.fn().mockReturnValue(true),
    getToken: vi.fn().mockReturnValue('tok'),
  } as unknown as Session;

  const messageService = { add: vi.fn() } as unknown as MessageService;

  return { accountService, session, messageService };
}

describe('Profile', () => {
  let component: Profile;
  let fixture: ComponentFixture<Profile>;
  let accountService: ReturnType<typeof buildProviders>['accountService'];
  let messageService: ReturnType<typeof buildProviders>['messageService'];

  beforeEach(async () => {
    const providers = buildProviders();
    accountService = providers.accountService;
    messageService = providers.messageService;

    await TestBed.configureTestingModule({
      imports: [Profile],
      providers: [
        provideTranslateService(),
        { provide: AccountService, useValue: accountService },
        { provide: Session, useValue: providers.session },
        { provide: MessageService, useValue: messageService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Profile);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should call getProfile on init', () => {
    expect(accountService.getProfile).toHaveBeenCalledTimes(1);
  });

  it('should populate form after profile loads with normalized phone', () => {
    expect(component.profileForm.controls.firstName.value).toBe('Adrian');
    expect(component.profileForm.controls.lastName.value).toBe('User');
    expect(component.profileForm.controls.phone.value).toBe('1012345678');
    expect(component.photoUrl()).toBe('https://example.com/avatar.jpg');
    expect(component.getGenderLabel()).toBeTruthy();
  });

  it('should support response without payload wrapper', async () => {
    const directUserResponse: ProfileResponse = {
      user: {
        id: '2',
        username: 'direct',
        email: 'direct@rose.com',
        phone: '01123456789',
        firstName: 'Direct',
        lastName: 'Admin',
        gender: 'FEMALE',
        photo: null,
        emailVerified: true,
        phoneVerified: true,
        role: 'ADMIN',
      },
    };

    const directProviders = buildProviders({
      getProfile: vi.fn().mockReturnValue(of(directUserResponse)),
    });

    await TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [Profile],
      providers: [
        provideTranslateService(),
        { provide: AccountService, useValue: directProviders.accountService },
        { provide: Session, useValue: directProviders.session },
        { provide: MessageService, useValue: directProviders.messageService },
      ],
    }).compileComponents();

    const newFixture = TestBed.createComponent(Profile);
    const newComp = newFixture.componentInstance;
    newFixture.detectChanges();
    await newFixture.whenStable();

    expect(newComp.profileForm.controls.firstName.value).toBe('Direct');
    expect(newComp.profileForm.controls.lastName.value).toBe('Admin');
  });

  it('should fallback to initials on image error', () => {
    component.onImageError();
    expect(component.imageError()).toBe(true);
    expect(component.getInitials()).toBe('AU');
  });

  it('email control should be disabled (read-only)', () => {
    expect(component.profileForm.controls.email.disabled).toBe(true);
  });

  it('gender control should be disabled (read-only — PATCH does not support it)', () => {
    expect(component.profileForm.controls.gender.disabled).toBe(true);
  });

  it('should show error toast when profile load fails', async () => {
    const errorProviders = buildProviders({
      getProfile: vi.fn().mockReturnValue(throwError(() => ({ error: { message: 'Server error' } }))),
    });

    await TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [Profile],
      providers: [
        provideTranslateService(),
        { provide: AccountService, useValue: errorProviders.accountService },
        { provide: Session, useValue: errorProviders.session },
        { provide: MessageService, useValue: errorProviders.messageService },
      ],
    }).compileComponents();

    const errorFixture = TestBed.createComponent(Profile);
    errorFixture.detectChanges();
    await errorFixture.whenStable();

    expect(errorProviders.messageService.add).toHaveBeenCalledWith(
      expect.objectContaining({ severity: 'error' })
    );
  });

  it('should reject files with wrong type', () => {
    const event = {
      target: {
        files: [new File(['data'], 'test.svg', { type: 'image/svg+xml' })],
        value: '',
      },
    } as unknown as Event;
    component.onFileSelected(event);
    expect(accountService.uploadPhoto).not.toHaveBeenCalled();
    expect(messageService.add).toHaveBeenCalledWith(expect.objectContaining({ severity: 'error' }));
  });

  it('should reject files exceeding 5 MB', () => {
    const bigContent = new Uint8Array(6 * 1024 * 1024);
    const file = new File([bigContent], 'big.jpg', { type: 'image/jpeg' });
    const event = { target: { files: [file], value: '' } } as unknown as Event;
    component.onFileSelected(event);
    expect(accountService.uploadPhoto).not.toHaveBeenCalled();
    expect(messageService.add).toHaveBeenCalledWith(expect.objectContaining({ severity: 'error' }));
  });

  it('should upload valid photo and update profile', async () => {
    const file = new File(['data'], 'photo.jpg', { type: 'image/jpeg' });
    const event = { target: { files: [file], value: '' } } as unknown as Event;
    component.onFileSelected(event);
    await fixture.whenStable();
    expect(accountService.uploadPhoto).toHaveBeenCalledWith(file);
    expect(accountService.updateProfile).toHaveBeenCalledWith(
      expect.objectContaining({ photo: 'http://img.url/photo.jpg' })
    );
  });

  it('should normalize phone with +20 prefix on save', () => {
    component.profileForm.controls.phone.setValue('1098765432');
    component.saveProfile();
    const call = (accountService.updateProfile as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(call.phone).toBe('+201098765432');
  });

  it('should emit deleteAccountRequested when delete button clicked', () => {
    const spy = vi.spyOn(component.deleteAccountRequested, 'emit');
    component.onDeleteAccountClick();
    expect(spy).toHaveBeenCalled();
  });

  it('should emit changePasswordRequested when change password button clicked', () => {
    const spy = vi.spyOn(component.changePasswordRequested, 'emit');
    component.onChangePasswordClick();
    expect(spy).toHaveBeenCalled();
  });
});
