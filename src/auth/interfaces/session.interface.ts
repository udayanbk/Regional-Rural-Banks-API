export interface SessionUser {
  id: number;
  employeeName: string;
  employeeId: string;
  email: string;
  bankId: number;
  bankName: string;
  portal: string;
  role: string;
  permissions: string[];
}

export type SessionData =
  | {
      authenticated: false;
      user?: never;
    }
  | {
      authenticated: true;
      user: SessionUser;
    };