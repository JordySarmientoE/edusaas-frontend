export type UserRole =
  | 'super_admin'
  | 'school_admin'
  | 'teacher'
  | 'student'
  | 'parent';

export interface AuthMembership {
  id: string;
  schoolId: string;
  role: UserRole;
  status: 'pending' | 'active' | 'inactive';
  schoolName?: string | null;
  schoolSlug?: string | null;
}

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole | null;
  schoolId: string | null;
  membershipId?: string | null;
  schoolName?: string;
  avatarUrl?: string | null;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface LoginResponse {
  accessToken?: string | null;
  refreshToken?: string | null;
  contextToken?: string | null;
  activeMembershipId: string | null;
  requiresMembershipSelection: boolean;
  user: AuthUser;
  memberships: AuthMembership[];
}

export interface ContextSelectionResponse extends AuthTokens {
  contextToken: string;
  activeMembershipId: string | null;
  activeMembership: AuthMembership | null;
}
