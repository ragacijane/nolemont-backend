type AuthUser = {
  password?: string;
  refreshToken?: string;
  [key: string]: unknown;
};

export function toSafeAuthUser<T extends AuthUser>(user: T) {
  const { password, refreshToken, ...safeUser } = user;

  return safeUser;
}
