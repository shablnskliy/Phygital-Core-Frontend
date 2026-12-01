"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { Button } from "@/shared/ui/Button";
import { Modal } from "@/shared/ui/Modal";
import { useApp } from "@/shared/providers";
import { useAuth } from "@/entities/user";

type Step = "form" | "code" | "resetRequest" | "resetConfirm";

export function AuthModal({
  initialMode,
  next,
  onClose,
}: {
  initialMode: "login" | "register";
  next?: string;
  onClose: () => void;
}) {
  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [step, setStep] = useState<Step>("form");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [visible, setVisible] = useState(false);
  const [email, setEmail] = useState("");
  const { login, register, verifyEmail, resendCode, requestPasswordReset, resetPassword } =
    useAuth();
  const { notify } = useApp();
  const router = useRouter();

  const go = (current: { role: string }) => {
    onClose();
    router.push(
      next && next.startsWith("/") ? next : current.role === "ADMIN" ? "/admin" : "/profile",
    );
  };

  const switchMode = (value: "login" | "register") => {
    setError("");
    setVisible(false);
    setStep("form");
    setMode(value);
  };

  const submitAuth = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const currentEmail = String(data.get("email") || "").trim();
    const password = String(data.get("password") || "");
    const confirmation = String(data.get("confirmation") || "");
    setError("");
    if (!/^\S+@\S+\.\S+$/.test(currentEmail)) return setError("Введите корректный email");
    if (password.length < 8) return setError("Пароль должен содержать не менее 8 символов");
    if (mode === "register" && password !== confirmation) return setError("Пароли не совпадают");
    if (mode === "register" && data.get("privacyAccepted") !== "on")
      return setError("Подтвердите согласие с политикой конфиденциальности");
    setBusy(true);
    try {
      if (mode === "login") {
        const current = await login(currentEmail, password);
        notify("Вход выполнен");
        go(current);
        return;
      }
      const result = await register({
        firstName: String(data.get("firstName") || "").trim(),
        lastName: String(data.get("lastName") || "").trim(),
        email: currentEmail,
        password,
      });
      setEmail(currentEmail);
      if (result.requiresVerification) {
        setStep("code");
        notify("Код подтверждения отправлен на почту");
      } else {
        notify("Аккаунт создан");
        go(result.user);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Не удалось выполнить действие");
    } finally {
      setBusy(false);
    }
  };

  const submitCode = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const code = String(new FormData(event.currentTarget).get("code") || "").trim();
    setError("");
    if (!/^\d{6}$/.test(code)) return setError("Введите 6-значный код из письма");
    setBusy(true);
    try {
      const current = await verifyEmail(email, code);
      notify("Email подтверждён, аккаунт активирован");
      go(current);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Не удалось подтвердить код");
    } finally {
      setBusy(false);
    }
  };

  const submitResetRequest = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const currentEmail = String(new FormData(event.currentTarget).get("email") || "").trim();
    setError("");
    if (!/^\S+@\S+\.\S+$/.test(currentEmail)) return setError("Введите корректный email");
    setBusy(true);
    try {
      await requestPasswordReset(currentEmail);
      setEmail(currentEmail);
      setStep("resetConfirm");
      notify("Если аккаунт существует, код отправлен на почту");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Не удалось отправить код");
    } finally {
      setBusy(false);
    }
  };

  const submitResetConfirm = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const code = String(data.get("code") || "").trim();
    const password = String(data.get("password") || "");
    const confirmation = String(data.get("confirmation") || "");
    setError("");
    if (!/^\d{6}$/.test(code)) return setError("Введите 6-значный код из письма");
    if (password.length < 8) return setError("Пароль должен содержать не менее 8 символов");
    if (password !== confirmation) return setError("Пароли не совпадают");
    setBusy(true);
    try {
      await resetPassword(email, code, password);
      notify("Пароль изменён, войдите с новым паролем");
      setStep("form");
      setMode("login");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Не удалось изменить пароль");
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await resendCode(email, step === "resetConfirm" ? "reset_password" : "verify_email");
      notify("Код отправлен повторно");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Не удалось отправить код");
    } finally {
      setBusy(false);
    }
  };

  const titles: Record<Step, { title: string; subtitle: string }> = {
    form: {
      title: mode === "login" ? "Вход в Phygital Core" : "Создать аккаунт",
      subtitle:
        mode === "login"
          ? "Продолжите путь своей команды."
          : "Присоединяйтесь к фиджитал-сообществу.",
    },
    code: { title: "Подтвердите email", subtitle: `Код отправлен на ${email}` },
    resetRequest: { title: "Восстановление пароля", subtitle: "Укажите email аккаунта." },
    resetConfirm: { title: "Новый пароль", subtitle: `Код отправлен на ${email}` },
  };

  return (
    <Modal
      title={titles[step].title}
      subtitle={titles[step].subtitle}
      onClose={onClose}
      busy={busy}
    >
      <div className="auth-modal-view" key={step + mode}>
        {step === "form" && (
          <form onSubmit={submitAuth} aria-busy={busy}>
            {mode === "register" && (
              <div className="form-split">
                <label>
                  <span>
                    Имя <b className="required">*</b>
                  </span>
                  <input name="firstName" autoComplete="given-name" minLength={2} required />
                </label>
                <label>
                  <span>
                    Фамилия <b className="required">*</b>
                  </span>
                  <input name="lastName" autoComplete="family-name" minLength={2} required />
                </label>
              </div>
            )}
            <label>
              <span>
                Email <b className="required">*</b>
              </span>
              <input
                name="email"
                type="email"
                autoComplete="email"
                placeholder="name@example.ru"
                defaultValue={email}
                required
              />
            </label>
            <label>
              <span>
                Пароль <b className="required">*</b>
              </span>
              <span className="password-control">
                <input
                  name="password"
                  type={visible ? "text" : "password"}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  minLength={8}
                  required
                />
                <button
                  type="button"
                  onClick={() => setVisible((value) => !value)}
                  aria-label={visible ? "Скрыть пароль" : "Показать пароль"}
                >
                  {visible ? <EyeOff /> : <Eye />}
                </button>
              </span>
            </label>
            {mode === "register" && (
              <label>
                <span>
                  Подтвердите пароль <b className="required">*</b>
                </span>
                <input
                  name="confirmation"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                />
              </label>
            )}
            {mode === "login" && (
              <div className="auth-remember">
                <label>
                  <input name="remember" type="checkbox" /> <span>Запомнить меня</span>
                </label>
                <button
                  type="button"
                  className="auth-link"
                  onClick={() => {
                    setError("");
                    setStep("resetRequest");
                  }}
                >
                  Забыли пароль?
                </button>
              </div>
            )}
            {mode === "register" && (
              <label className="auth-remember auth-privacy">
                <input name="privacyAccepted" type="checkbox" required disabled={busy} />
                <span>
                  Я согласен с{" "}
                  <Link href="/privacy" target="_blank" rel="noopener noreferrer">
                    политикой конфиденциальности
                  </Link>
                </span>
              </label>
            )}
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <Button variant="primary" className="auth-modal-submit" loading={busy} type="submit">
              {mode === "login" ? "Войти" : "Зарегистрироваться"}
              <ArrowRight />
            </Button>
          </form>
        )}

        {step === "code" && (
          <form onSubmit={submitCode} aria-busy={busy}>
            <label>
              <span>
                Код из письма <b className="required">*</b>
              </span>
              <input
                name="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="\d{6}"
                maxLength={6}
                placeholder="000000"
                required
              />
            </label>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <Button variant="primary" className="auth-modal-submit" loading={busy} type="submit">
              Подтвердить
              <ArrowRight />
            </Button>
            <button type="button" className="auth-link" onClick={resend} disabled={busy}>
              Отправить код повторно
            </button>
          </form>
        )}

        {step === "resetRequest" && (
          <form onSubmit={submitResetRequest} aria-busy={busy}>
            <label>
              <span>
                Email <b className="required">*</b>
              </span>
              <input name="email" type="email" defaultValue={email} required />
            </label>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <Button variant="primary" className="auth-modal-submit" loading={busy} type="submit">
              Отправить код
              <ArrowRight />
            </Button>
            <button type="button" className="auth-link" onClick={() => setStep("form")}>
              Вернуться ко входу
            </button>
          </form>
        )}

        {step === "resetConfirm" && (
          <form onSubmit={submitResetConfirm} aria-busy={busy}>
            <label>
              <span>
                Код из письма <b className="required">*</b>
              </span>
              <input
                name="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="\d{6}"
                maxLength={6}
                placeholder="000000"
                required
              />
            </label>
            <label>
              <span>
                Новый пароль <b className="required">*</b>
              </span>
              <input
                name="password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
              />
            </label>
            <label>
              <span>
                Повторите пароль <b className="required">*</b>
              </span>
              <input
                name="confirmation"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
              />
            </label>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <Button variant="primary" className="auth-modal-submit" loading={busy} type="submit">
              Сохранить пароль
              <ArrowRight />
            </Button>
            <button type="button" className="auth-link" onClick={resend} disabled={busy}>
              Отправить код повторно
            </button>
          </form>
        )}

        {(step === "form" || step === "code") && (
          <p className="auth-modal-switch">
            {mode === "login" ? "Нет аккаунта?" : "Уже есть аккаунт?"}{" "}
            <button
              type="button"
              onClick={() => switchMode(mode === "login" ? "register" : "login")}
            >
              {mode === "login" ? "Зарегистрироваться" : "Войти"}
            </button>
          </p>
        )}
      </div>
    </Modal>
  );
}
