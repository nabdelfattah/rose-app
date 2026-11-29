import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { provideTranslateService } from '@ngx-translate/core';
import { MessageService } from '@openng/optimus-ui/api';
import { Account } from './account';
import { AccountService } from './account.service';
import { Session } from '../../core/services/session';

describe('Account', () => {
  let component: Account;
  let fixture: ComponentFixture<Account>;
  let mockAccountService: {
    getProfile: ReturnType<typeof vi.fn>;
    deleteAccount: ReturnType<typeof vi.fn>;
  };
  let mockSession: {
    getUser: ReturnType<typeof vi.fn>;
    clear: ReturnType<typeof vi.fn>;
  };
  let mockRouter: {
    navigateByUrl: ReturnType<typeof vi.fn>;
  };
  let mockMessageService: {
    add: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    mockAccountService = {
      getProfile: vi.fn().mockReturnValue(
        of({
          status: true,
          code: 200,
          payload: {
            user: {
              id: '1',
              username: 'adrian',
              email: 'adrian@rose.com',
              firstName: 'Adrian',
              lastName: 'User',
              phone: '+201012345678',
              gender: 'MALE',
              photo: null,
              emailVerified: true,
              phoneVerified: true,
              role: 'ADMIN',
            },
          },
        })
      ),
      deleteAccount: vi.fn().mockReturnValue(of({})),
    };

    mockSession = {
      getUser: vi.fn().mockReturnValue({ role: 'ADMIN', token: 'fake-token' }),
      clear: vi.fn(),
    };

    mockRouter = {
      navigateByUrl: vi.fn(),
    };

    mockMessageService = {
      add: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [Account],
      providers: [
        provideTranslateService(),
        { provide: Router, useValue: mockRouter },
        { provide: Session, useValue: mockSession },
      ],
    })
      .overrideComponent(Account, {
        set: {
          providers: [
            { provide: AccountService, useValue: mockAccountService },
            { provide: MessageService, useValue: mockMessageService },
          ],
        },
      })
      .compileComponents();

    fixture = TestBed.createComponent(Account);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should default to profile view and switch to password view and back', () => {
    expect(component.currentView()).toBe('profile');
    component.showPasswordView();
    expect(component.currentView()).toBe('password');
    component.showProfileView();
    expect(component.currentView()).toBe('profile');
  });

  it('should show delete modal on delete requested', () => {
    expect(component.showDeleteModal()).toBe(false);
    component.onDeleteAccountRequested();
    expect(component.showDeleteModal()).toBe(true);
  });

  it('should hide delete modal on cancel', () => {
    component.onDeleteAccountRequested();
    expect(component.showDeleteModal()).toBe(true);
    component.onDeleteCancelled();
    expect(component.showDeleteModal()).toBe(false);
  });

  it('should call deleteAccount, clear session, and navigate to login on confirmed deletion', async () => {
    component.onDeleteAccountRequested();
    component.onDeleteConfirmed();

    expect(mockAccountService.deleteAccount).toHaveBeenCalled();
    await fixture.whenStable();

    expect(component.deleting()).toBe(false);
    expect(component.showDeleteModal()).toBe(false);
    expect(mockSession.clear).toHaveBeenCalled();
    expect(mockRouter.navigateByUrl).toHaveBeenCalledWith('/login');
    expect(mockMessageService.add).toHaveBeenCalledWith(
      expect.objectContaining({ severity: 'success' })
    );
  });

  it('should handle delete account failure', async () => {
    mockAccountService.deleteAccount.mockReturnValue(
      throwError(() => ({ error: { message: 'Failed to delete' } }))
    );

    component.onDeleteAccountRequested();
    component.onDeleteConfirmed();
    await fixture.whenStable();

    expect(component.deleting()).toBe(false);
    expect(mockSession.clear).not.toHaveBeenCalled();
    expect(mockRouter.navigateByUrl).not.toHaveBeenCalled();
    expect(mockMessageService.add).toHaveBeenCalledWith(
      expect.objectContaining({ severity: 'error' })
    );
  });
});
