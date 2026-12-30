import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import AuthForm from "@/components/AuthForm";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage() {
  if (await getSession()) {
    redirect("/fields");
  }

  return (
    <div className="mx-auto max-w-sm">
      <h1 className="text-2xl font-semibold">Log in</h1>
      <AuthForm mode="login" />
      <p className="mt-4">
        No account yet?{" "}
        <Link href="/register" className="text-green-800 underline">
          Register
        </Link>
      </p>
    </div>
  );
}
