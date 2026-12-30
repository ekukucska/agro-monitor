import type { Metadata } from "next";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "My fields",
  robots: { index: false, follow: false },
};

export default async function FieldsPage() {
  const session = await requireSession();

  return (
    <>
      <h1 className="text-2xl font-semibold">My fields</h1>
      <p className="mt-4">
        Welcome, {session.user.name}! You have not added any fields yet.
      </p>
    </>
  );
}
