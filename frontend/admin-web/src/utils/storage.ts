export type StoredUser = {
  id: number;
  username: string;
  role: string;
  accountStatus: string;
  memberExpireAt: string | null;
  isMember: boolean;
};

export type StoredAuth = {
  accessToken: string;
  refreshToken: string;
  user: StoredUser;
};

const AUTH_KEY = "chat-admin-auth";

export function getStoredAuth(): StoredAuth | null {
  const raw = localStorage.getItem(AUTH_KEY);
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as StoredAuth;
  } catch {
    localStorage.removeItem(AUTH_KEY);
    return null;
  }
}

export function setStoredAuth(auth: StoredAuth) {
  localStorage.setItem(AUTH_KEY, JSON.stringify(auth));
}

export function clearStoredAuth() {
  localStorage.removeItem(AUTH_KEY);
}