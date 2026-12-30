"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

const inputClass =
  "mt-1 w-full rounded border border-gray-400 bg-white px-3 py-2";

function errorMessage(error: { code?: string; status: number }) {
  if (error.status === 429) {
    return "Too many attempts. Wait a moment and try again.";
  }
  switch (error.code) {
    case "INVALID_EMAIL_OR_PASSWORD":
      return "Wrong email or password.";
    case "USER_ALREADY_EXISTS":
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return "An account with this email already exists.";
    case "INVALID_EMAIL":
      return "The email address is not valid.";
    case "PASSWORD_TOO_SHORT":
      return "The password must have at least 8 characters.";
    case "PASSWORD_TOO_LONG":
      return "The password can have at most 128 characters.";
    default:
      return "Something went wrong. Please try again.";
  }
}

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const isRegister = mode === "register";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setPending(true);

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));

    try {
      const { error } = isRegister
        ? await authClient.signUp.email({
            name: String(form.get("name")).trim(),
            email,
            password,
          })
        : await authClient.signIn.email({ email, password });

      if (error) {
        setMessage(errorMessage(error));
        return;
      }
      router.push("/fields");
      router.refresh();
    } catch {
      setMessage("The server is not responding. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    // method="post" keeps the password out of the URL if JavaScript has not loaded.
    <form method="post" onSubmit={handleSubmit} className="mt-6 space-y-4">
      {isRegister && (
        <label className="block">
          Name
          <input
            name="name"
            autoComplete="name"
            required
            pattern=".*\S.*"
            title="Enter your name"
            className={inputClass}
          />
        </label>
      )}
      <label className="block">
        Email
        <input
          name="email"
          type="email"
          autoComplete="email"
          required
          className={inputClass}
        />
      </label>
      <label className="block">
        {isRegister ? "Password (at least 8 characters)" : "Password"}
        <input
          name="password"
          type="password"
          autoComplete={isRegister ? "new-password" : "current-password"}
          minLength={isRegister ? 8 : undefined}
          maxLength={128}
          required
          className={inputClass}
        />
      </label>
      {message && (
        <p role="alert" className="text-red-700">
          {message}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="w-full cursor-pointer rounded bg-green-700 px-4 py-2 font-medium text-white hover:bg-green-800 disabled:opacity-60"
      >
        {isRegister ? "Create account" : "Log in"}
      </button>
    </form>
  );
}
