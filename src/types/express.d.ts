declare namespace Express {
  export interface User {
    id?: string;
    sub?: string;
    email?: string;
    password?: string;
    refreshToken?: string;
    [key: string]: unknown;
  }

  export interface Request {
    cookies?: Record<string, string | undefined>;
  }
}
