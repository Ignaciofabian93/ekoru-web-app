import { act, renderHook } from "@testing-library/react";
import { AxiosError, AxiosHeaders } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { toCodeDigits, useLogin } from "./useLogin";

const state = vi.hoisted(() => ({
  login: vi.fn(),
  verify: vi.fn(),
  resend: vi.fn(),
  fetchMe: vi.fn(),
  clearStore: vi.fn(),
  setSeller: vi.fn(),
  replace: vi.fn(),
  refresh: vi.fn(),
  toastError: vi.fn(),
  toastSuccess: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useParams: () => ({ lang: "es-CL" }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/hooks/useNavigation", () => ({
  useNavigation: () => ({ replace: state.replace, refresh: state.refresh }),
}));
vi.mock("@/hooks/useToast", () => ({
  useToast: () => ({ error: state.toastError, success: state.toastSuccess }),
}));
vi.mock("@/store/useAuthStore", () => ({
  default: (select: (s: { setSeller: typeof state.setSeller }) => unknown) =>
    select({ setSeller: state.setSeller }),
}));
vi.mock("@apollo/client/react", () => ({
  useApolloClient: () => ({ clearStore: state.clearStore }),
  useLazyQuery: () => [state.fetchMe],
}));
vi.mock("@/lib/api/auth", () => ({
  Login: state.login,
  VerifyLoginCode: state.verify,
  ResendLoginCode: state.resend,
  TWO_FACTOR_EXPIRED: "TWO_FACTOR_EXPIRED",
}));

const challenge = {
  twoFactorRequired: true,
  challengeToken: "challenge-1",
  methods: ["EMAIL"],
  codeSent: true,
  expiresInSeconds: 600,
  resendAfterSeconds: 60,
  message: "Te enviamos un código de 6 dígitos a tu correo.",
};

const submitEvent = () =>
  ({ preventDefault: vi.fn() }) as unknown as React.SyntheticEvent<HTMLFormElement>;

function gatewayError(status: number, data: Record<string, unknown>) {
  const headers = new AxiosHeaders();
  return new AxiosError("Request failed", String(status), undefined, undefined, {
    status,
    statusText: "",
    data,
    headers,
    config: { headers },
  });
}

async function signInWithPassword(result: { current: ReturnType<typeof useLogin> }) {
  act(() => {
    result.current.setEmail(" Ana@Example.com ");
    result.current.setPassword("password123");
  });
  await act(async () => {
    await result.current.handleSubmit(submitEvent());
  });
}

describe("useLogin: two-step verification (WEB-20)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    state.clearStore.mockResolvedValue(undefined);
    state.fetchMe.mockResolvedValue({ data: { me: { id: "seller-1" } } });
  });

  it("says it can show the code step, and signs in straight away when none is due", async () => {
    state.login.mockResolvedValue({ message: "ok" });
    const { result } = renderHook(() => useLogin());

    await signInWithPassword(result);

    expect(state.login).toHaveBeenCalledWith({
      email: "ana@example.com",
      password: "password123",
    });
    expect(result.current.step).toBe("password");
    expect(state.setSeller).toHaveBeenCalledWith({ id: "seller-1" });
    expect(state.replace).toHaveBeenCalledWith({ route: "/es-CL/profile" });
  });

  it("asks for the code instead of signing in when the gateway sends a challenge", async () => {
    state.login.mockResolvedValue(challenge);
    const { result } = renderHook(() => useLogin());

    await signInWithPassword(result);

    expect(result.current.step).toBe("code");
    expect(result.current.notice).toBe(challenge.message);
    expect(result.current.resendIn).toBe(60);
    expect(state.fetchMe).not.toHaveBeenCalled();
    expect(state.replace).not.toHaveBeenCalled();
  });

  it("signs in with the code", async () => {
    state.login.mockResolvedValue(challenge);
    state.verify.mockResolvedValue({ message: "ok" });
    const { result } = renderHook(() => useLogin());
    await signInWithPassword(result);

    act(() => result.current.setCode("123 456"));
    expect(result.current.code).toBe("123456");
    await act(async () => {
      await result.current.handleVerify(submitEvent());
    });

    expect(state.verify).toHaveBeenCalledWith({ challengeToken: "challenge-1", code: "123456" });
    expect(state.replace).toHaveBeenCalledWith({ route: "/es-CL/profile" });
  });

  it("stays on the code step after a wrong code, with the gateway's words", async () => {
    state.login.mockResolvedValue(challenge);
    state.verify.mockRejectedValue(gatewayError(400, { message: "El código no es correcto." }));
    const { result } = renderHook(() => useLogin());
    await signInWithPassword(result);

    act(() => result.current.setCode("000000"));
    await act(async () => {
      await result.current.handleVerify(submitEvent());
    });

    expect(state.toastError).toHaveBeenCalledWith("El código no es correcto.");
    expect(result.current.step).toBe("code");
    expect(result.current.code).toBe("");
  });

  it("goes back to the password when the challenge is gone", async () => {
    state.login.mockResolvedValue(challenge);
    state.verify.mockRejectedValue(
      gatewayError(400, { message: "Inicia sesión de nuevo.", code: "TWO_FACTOR_EXPIRED" }),
    );
    const { result } = renderHook(() => useLogin());
    await signInWithPassword(result);

    act(() => result.current.setCode("000000"));
    await act(async () => {
      await result.current.handleVerify(submitEvent());
    });

    expect(result.current.step).toBe("password");
    expect(result.current.password).toBe("password123");
  });

  it("sends another code only once the wait is over", async () => {
    state.login.mockResolvedValue({ ...challenge, resendAfterSeconds: 0 });
    state.resend.mockResolvedValue({
      codeSent: true,
      expiresInSeconds: 600,
      resendAfterSeconds: 60,
      message: "Te enviamos un código de 6 dígitos a tu correo.",
    });
    const { result } = renderHook(() => useLogin());
    await signInWithPassword(result);

    await act(async () => {
      await result.current.handleResend();
    });
    expect(state.resend).toHaveBeenCalledWith({ challengeToken: "challenge-1" });
    expect(result.current.resendIn).toBe(60);

    await act(async () => {
      await result.current.handleResend();
    });
    expect(state.resend).toHaveBeenCalledTimes(1);
  });
});

describe("toCodeDigits", () => {
  it("keeps up to six digits", () => {
    expect(toCodeDigits("12-34 56")).toBe("123456");
    expect(toCodeDigits("1234567")).toBe("123456");
    expect(toCodeDigits("abc")).toBe("");
  });
});
