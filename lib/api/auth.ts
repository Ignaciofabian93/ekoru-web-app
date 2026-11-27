import api from "./client";

export type LogoutResponse = { success: boolean; message: string };
export type RefreshResponse = { success: boolean };

/** Signed in: the session cookies are set. */
export type SessionResponse = { message: string; twoFactorRequired?: undefined };

/**
 * The password was right, and the seller turned two-step verification on
 * (WEB-20): no cookies yet, a code went to their email.
 */
export type TwoFactorChallenge = {
  twoFactorRequired: true;
  challengeToken: string;
  methods: Array<"EMAIL" | "BIOMETRIC">;
  codeSent: boolean;
  expiresInSeconds: number;
  resendAfterSeconds: number;
  message: string;
};

export type LoginResponse = SessionResponse | TwoFactorChallenge;

export type ResendResponse = {
  codeSent: boolean;
  expiresInSeconds: number;
  resendAfterSeconds: number;
  message: string;
};

/** The gateway's `code` on a 400 when the challenge is gone: start over. */
export const TWO_FACTOR_EXPIRED = "TWO_FACTOR_EXPIRED";

export async function Login({ email, password }: { email: string; password: string }) {
  // `twoFactor` says this client can show the code step; without it the
  // gateway refuses an account that uses one, rather than half-signing in.
  const { data } = await api.post<LoginResponse>("/auth/login", {
    email,
    password,
    twoFactor: true,
  });
  return data;
}

export async function VerifyLoginCode({
  challengeToken,
  code,
}: {
  challengeToken: string;
  code: string;
}) {
  const { data } = await api.post<SessionResponse>("/auth/verify", { challengeToken, code });
  return data;
}

export async function ResendLoginCode({ challengeToken }: { challengeToken: string }) {
  const { data } = await api.post<ResendResponse>("/auth/resend", { challengeToken });
  return data;
}

export async function Logout() {
  const { data } = await api.post<LogoutResponse>("/auth/logout");
  return data;
}

// The axios client refreshes automatically on 401 — this is exposed for
// explicit manual refresh (e.g. polling, app focus).
export async function RefreshToken() {
  const { data } = await api.post<RefreshResponse>("/auth/refresh");
  return data;
}
