export type JwtUser = {
  sub: number;
  username: string;
  role: string;
  memberExpireAt: string | null;
};