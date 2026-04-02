export type UserRole = "player" | "admin";

export interface UserAllowlistDocument {
  email: string;
  displayName: string | null;
  role: UserRole;
  isActive: boolean;
  createdAt: Date;
}

export interface UserAllowlistRecord extends UserAllowlistDocument {
  id: string;
}

export interface UserDocument {
  displayName: string | null;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt: Date;
}

export interface UserRecord extends UserDocument {
  id: string;
}

export interface AuthenticatedUser {
  uid: string;
  documentId: string;
  displayName: string | null;
  email: string;
  role: UserRole;
  isActive: boolean;
}
