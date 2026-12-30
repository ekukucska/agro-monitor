import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import AuthForm from "@/components/AuthForm";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Register" };

export default async function RegisterPage() {
  if (await getSession()) {
    redirect("/fields");
  }

  return (
    <div className="mx-auto max-w-sm">
      <h1 className="text-2xl font-semibold">Register</h1>
      <AuthForm mode="register" />
      <p className="mt-4">
        Already have an account?{" "}
        <Link href="/login" className="text-green-800 underline">
          Log in
        </Link>
      </p>
    </div>
  );
}
