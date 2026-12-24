"use client";
import { REGISTER_BUSINESS, REGISTER_PERSON } from "@/graphql/auth/register";
import { CURRENT_TERMS_VERSION } from "@/graphql/legal/terms";
import {
  DEFAULT_LANGUAGE,
  LANGUAGE_COOKIE,
  type SupportedLanguage,
} from "@/constants/settings";
import { useNavigation } from "@/hooks/useNavigation";
import { useToast } from "@/hooks/useToast";
import { useTranslation } from "@/i18n/context";
import type { BusinessType, SellerType } from "@/types/enums";
import { getCookie } from "@/utils/cookies";
import { sanitizeOnSubmit } from "@/utils/inputValidations";
import { safeRedirectPath } from "@/utils/safeRedirect";
import { useMutation, useQuery } from "@apollo/client/react";
import { useParams } from "next/navigation";
import { useState } from "react";
import { apiLanguage } from "@/i18n/locale";

/** Bounds of the message a business writes for EKORU's review (mirrors ekoru-users). */
export const APPLICATION_MESSAGE_MIN = 50;
export const APPLICATION_MESSAGE_MAX = 3000;

/**
 * Read at submit time rather than via `useSearchParams`, which would opt the
 * statically prerendered register page out of SSG for a value only needed once
 * the form is sent. Same-origin relative paths only, to avoid an open redirect.
 */
function readSafeRedirect(): string | null {
  if (typeof window === "undefined") return null;
  const requested = new URLSearchParams(window.location.search).get("redirectTo");
  return safeRedirectPath(requested);
}

export function useRegister() {
  const { replace } = useNavigation();
  const params = useParams<{ lang?: SupportedLanguage }>();
  const toast = useToast();
  const { t } = useTranslation("auth");

  const [sellerType, setSellerType] = useState<SellerType>("PERSON");
  const handleSellerType = (type: SellerType) => setSellerType(type);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [businessType, setBusinessType] = useState<BusinessType>("RETAIL");
  const [applicationMessage, setApplicationMessage] = useState("");
  // Set once a business application is sent: the account waits for EKORU's
  // review, so instead of the login page the form shows where we'll write.
  const [applicationSentTo, setApplicationSentTo] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);

  // The version the checkbox accepts (LEG-1). The API refuses a sign-up whose
  // version is no longer in force, so a form left open across a new version
  // asks to reload rather than recording the wrong text.
  const { data: termsData } = useQuery<{ currentTerms: { version: number } | null }>(
    CURRENT_TERMS_VERSION,
    { fetchPolicy: "network-only" },
  );
  const termsVersion = termsData?.currentTerms?.version ?? null;

  const [registerPerson, { loading: personLoading }] = useMutation(REGISTER_PERSON);
  const [registerBusiness, { loading: businessLoading }] = useMutation(REGISTER_BUSINESS);

  const loading = personLoading || businessLoading;

  const handleRegister = async (): Promise<boolean> => {
    // The active locale comes from the URL; fall back to the persisted cookie.
    const storedLanguage = params.lang ?? getCookie(LANGUAGE_COOKIE) ?? undefined;

    // Mobile keyboards and clipboard managers frequently introduce trailing
    // whitespace or capitalization on the email field. The backend rejects
    // unnormalized emails with a 400, so normalize before submit.
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPassword = password.trim();

    if (!termsAccepted) {
      toast.error(t("feedback.termsRequired"));
      return false;
    }
    const acceptedTermsVersion = termsVersion ?? undefined;

    try {
      if (sellerType === "PERSON") {
        await registerPerson({
          variables: {
            input: {
              sellerType,
              firstName: sanitizeOnSubmit(firstName),
              lastName: sanitizeOnSubmit(lastName),
              email: normalizedEmail,
              password: normalizedPassword,
              acceptedTermsVersion,
            },
            language: apiLanguage(storedLanguage),
          },
        });
      } else {
        await registerBusiness({
          variables: {
            input: {
              sellerType,
              businessType,
              businessName: sanitizeOnSubmit(businessName),
              displayName: sanitizeOnSubmit(displayName),
              // Trim only: the line breaks are kept in the email to EKORU.
              applicationMessage: applicationMessage.trim(),
              email: normalizedEmail,
              password: normalizedPassword,
              acceptedTermsVersion,
            },
            language: apiLanguage(storedLanguage),
          },
        });

        // A business can't sign in until EKORU approves it, so there is no
        // login to send it to yet.
        setApplicationSentTo(normalizedEmail);
        return true;
      }

      toast.success(t("feedback.registerSuccess"));
      const lang = storedLanguage ?? DEFAULT_LANGUAGE;
      // Registering doesn't sign the seller in, so carry any `redirectTo`
      // across to login — that's what finally honors it.
      const safeRedirect = readSafeRedirect();
      replace({
        route: safeRedirect
          ? `/${lang}/login?redirectTo=${encodeURIComponent(safeRedirect)}`
          : `/${lang}/login`,
      });
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Unexpected error");
      return false;
    }
  };

  return {
    sellerType,
    handleSellerType,
    firstName,
    setFirstName,
    lastName,
    setLastName,
    businessName,
    setBusinessName,
    displayName,
    setDisplayName,
    businessType,
    setBusinessType,
    applicationMessage,
    setApplicationMessage,
    applicationSentTo,
    email,
    setEmail,
    password,
    setPassword,
    confirmPassword,
    setConfirmPassword,
    termsAccepted,
    setTermsAccepted,
    loading,
    handleRegister,
  };
}
