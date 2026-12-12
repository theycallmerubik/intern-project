export interface UserRow {
  id: number;
  username: string;
  password_hash: string;
  full_name: string;
  is_active: boolean;
  created_at?: Date;
}

export interface RoleRow {
  id: number;
  name: string;
  description: string | null;
}

export interface PermissionRow {
  code: string;
  description: string | null;
}