"use client";
import { useEffect, useId, useRef } from "react";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { Button } from "@/components/Primitives/Button";
import { Input } from "@/components/Primitives/Inputs";
import { useTranslation } from "@/i18n/context";

/**
 * The second sign-in step (WEB-20): the 6-digit code from the email.
 *
 * One text field, not six boxes, so the browser's one-time-code autofill and
 * pasting both work. The instructions sit above the field, where a mobile
 * keyboard or an autofill popup can't cover them.
 */
export function LoginCodeForm({
  code,
  onCodeChange,
  onSubmit,
  onResend,
  onBack,
  notice,
  loading,
  resending,
  resendIn,
}: {
  code: string;
  onCodeChange: (value: string) => void;
  onSubmit: (e: React.SyntheticEvent<HTMLFormElement>) => void;
  onResend: () => void;
  onBack: () => void;
  notice: string;
  loading: boolean;
  resending: boolean;
  resendIn: number;
}) {
  const { t } = useTranslation("auth");
  const hintId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  // The password form just went away; put the cursor where the code goes.
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  return (
    <form onSubmit={onSubmit} method="post" className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold text-foreground">{t("twoFactor.title")}</h2>
        <p id={hintId} className="text-sm text-foreground-secondary" aria-live="polite">
          {notice || t("twoFactor.intro")} {t("twoFactor.expiry")}
        </p>
      </div>
      <Input
        ref={inputRef}
        name="code"
        label={t("twoFactor.codeLabel")}
        placeholder="000000"
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="\d{6}"
        // Longer than six so a pasted "123 456" reaches the digit filter whole.
        maxLength={12}
        value={code}
        onChangeText={onCodeChange}
        leftIcon={ShieldCheck}
        aria-describedby={hintId}
        style={{ fontFamily: "ui-monospace, monospace", letterSpacing: "0.35em" }}
        required
      />
      <Button
        text={t("twoFactor.verify")}
        type="submit"
        loading={loading}
        disabled={code.length !== 6}
        fullWidth
        size="md"
      />
      <div className="flex items-center justify-between gap-4 text-sm">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1 text-primary hover:underline"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          {t("twoFactor.back")}
        </button>
        <button
          type="button"
          onClick={onResend}
          disabled={resendIn > 0 || resending}
          className="font-semibold text-primary hover:underline disabled:cursor-not-allowed disabled:text-foreground-tertiary disabled:no-underline"
        >
          {resendIn > 0
            ? t("twoFactor.resendIn", { seconds: String(resendIn) })
            : t("twoFactor.resend")}
        </button>
      </div>
    </form>
  );
}
