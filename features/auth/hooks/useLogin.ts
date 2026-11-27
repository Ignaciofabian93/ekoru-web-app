"use client";
import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { isAxiosError } from "axios";
import { useApolloClient, useLazyQuery } from "@apollo/client/react";
import { Login, ResendLoginCode, TWO_FACTOR_EXPIRED, VerifyLoginCode } from "@/lib/api/auth";
import { GET_ME } from "@/graphql/auth/login";
import { DEFAULT_LANGUAGE, type SupportedLanguage } from "@/constants/settings";
import { useNavigation } from "@/hooks/useNavigation";
import { useToast } from "@/hooks/useToast";
import useAuthStore from "@/store/useAuthStore";
import type { Seller } from "@/types/user";
import { safeRedirectPath } from "@/utils/safeRedirect";

/** The message and the gateway's error code, when there is one. */
function readError(err: unknown): { message: string; code?: string } {
  if (!isAxiosError(err)) return { message: "Unexpected error" };
  const body = err.response?.data as { message?: string; code?: string } | undefined;
  return { message: body?.message ?? err.message, code: body?.code };
}

/** Digits only, at most six: what people paste often has spaces or dashes. */
export function toCodeDigits(value: string): string {
  return value.replace(/\D/g, "").slice(0, 6);
}

export function useLogin() {
  const { replace, refresh } = useNavigation();
  const params = useParams<{ lang?: SupportedLanguage }>();
  const searchParams = useSearchParams();
  const setSeller = useAuthStore((s) => s.setSeller);
  const client = useApolloClient();
  const toast = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  // Two-step verification (WEB-20): set once the password was right and the
  // gateway asked for the emailed code instead of signing in.
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [code, setCodeValue] = useState("");
  const [notice, setNotice] = useState("");
  const [resendAt, setResendAt] = useState(0);
  const [now, setNow] = useState(0);
  const [resending, setResending] = useState(false);

  const [fetchMe] = useLazyQuery<{ me: Seller }>(GET_ME, {
    fetchPolicy: "network-only",
  });

  // The "send again" countdown; it stops ticking once it reaches zero.
  useEffect(() => {
    if (!challengeToken) return;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (t >= resendAt) clearInterval(id);
    }, 1000);
    return () => clearInterval(id);
  }, [challengeToken, resendAt]);

  const resendIn = Math.max(0, Math.ceil((resendAt - now) / 1000));

  const waitBeforeResend = (seconds: number) => {
    const t = Date.now();
    setNow(t);
    setResendAt(t + seconds * 1000);
  };

  const backToPassword = () => {
    setChallengeToken(null);
    setCodeValue("");
    setNotice("");
  };

  const finishSignIn = async () => {
    // Drop any cache accumulated while logged out (or as a previous user).
    // Viewer-scoped queries — e.g. the marketplace grid, whose owner-exclusion
    // is derived server-side and not part of the cache key — must refetch
    // under the new identity instead of showing the previous viewer's list.
    await client.clearStore().catch(() => undefined);
    const { data } = await fetchMe();
    if (data?.me) setSeller(data.me);
    const lang = params.lang ?? DEFAULT_LANGUAGE;
    // Only honor a same-origin relative path to avoid open-redirects.
    const requested = searchParams.get("redirectTo");
    const safeRedirect = safeRedirectPath(requested) ?? `/${lang}/profile`;
    replace({ route: safeRedirect });
    refresh();
  };

  const handleSubmit = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    try {
      // Normalize email to match how it was stored on register; otherwise a
      // trailing space or capital letter from mobile autocomplete would cause
      // a 400 / "user not found" on an account that actually exists.
      const result = await Login({ email: email.trim().toLowerCase(), password: password.trim() });
      if (result.twoFactorRequired) {
        setChallengeToken(result.challengeToken);
        setCodeValue("");
        setNotice(result.message);
        waitBeforeResend(result.resendAfterSeconds);
        return;
      }
      await finishSignIn();
    } catch (err) {
      toast.error(readError(err).message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!challengeToken) return;
    setLoading(true);
    try {
      await VerifyLoginCode({ challengeToken, code });
      await finishSignIn();
    } catch (err) {
      const { message, code: errorCode } = readError(err);
      toast.error(message);
      if (errorCode === TWO_FACTOR_EXPIRED) backToPassword();
      else setCodeValue("");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!challengeToken || resendIn > 0 || resending) return;
    setResending(true);
    try {
      const result = await ResendLoginCode({ challengeToken });
      setNotice(result.message);
      toast.success(result.message);
      waitBeforeResend(result.resendAfterSeconds);
    } catch (err) {
      const { message, code: errorCode } = readError(err);
      toast.error(message);
      if (errorCode === TWO_FACTOR_EXPIRED) backToPassword();
    } finally {
      setResending(false);
    }
  };

  return {
    email,
    setEmail,
    password,
    setPassword,
    loading,
    handleSubmit,
    step: challengeToken ? ("code" as const) : ("password" as const),
    code,
    setCode: (value: string) => setCodeValue(toCodeDigits(value)),
    notice,
    resendIn,
    resending,
    handleVerify,
    handleResend,
    backToPassword,
  };
}
