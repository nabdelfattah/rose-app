export interface UserProfile {
  id: string;
  username: string;
  email: string;
  phone: string | null;
  firstName: string;
  lastName: string;
  gender: string | null;
  photo: string | null;
  profilePhoto?: string | null;
  emailVerified: boolean;
  phoneVerified: boolean;
  role: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProfileResponse {
  status?: boolean;
  code?: number;
  message?: string;
  payload?: {
    user?: UserProfile;
    [key: string]: unknown;
  };
  user?: UserProfile;
  data?: UserProfile;
}

export interface UpdateProfilePayload {
  firstName?: string;
  lastName?: string;
  photo?: string;
  phone?: string;
}

export interface UploadResponse {
  status?: boolean;
  code?: number;
  payload?: {
    url?: string;
    [key: string]: unknown;
  };
  url?: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface ChangePasswordResponse {
  status?: boolean;
  message?: string;
}
