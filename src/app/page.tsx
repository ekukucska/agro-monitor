import Link from "next/link";
import { getSession } from "@/lib/session";

export default async function HomePage() {
  const session = await getSession();

  return (
    <>
      <h1 className="text-3xl font-semibold">
        Know when to irrigate and when to wait for rain
      </h1>
      <p className="mt-4 max-w-2xl">
        Agro Monitor helps you follow the health of your crops and plan the
        irrigation of your fields.
      </p>
      <Link
        href={session ? "/fields" : "/register"}
        className="mt-6 inline-block rounded bg-green-700 px-4 py-2 font-medium text-white hover:bg-green-800"
      >
        {session ? "View my fields" : "Create account"}
      </Link>
    </>
  );
}
