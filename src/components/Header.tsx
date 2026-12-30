import Link from "next/link";
import LogoutButton from "@/components/LogoutButton";
import { getSession } from "@/lib/session";

export default async function Header() {
  const session = await getSession();

  return (
    <header className="bg-green-800 text-white">
      <nav className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <Link href="/" className="mr-auto text-lg font-semibold">
          Agro Monitor
        </Link>
        {session ? (
          <>
            <Link href="/fields" className="hover:underline">
              My fields
            </Link>
            <span className="text-green-100">{session.user.name}</span>
            <LogoutButton />
          </>
        ) : (
          <>
            <Link href="/login" className="hover:underline">
              Log in
            </Link>
            <Link href="/register" className="hover:underline">
              Register
            </Link>
          </>
        )}
      </nav>
    </header>
  );
}
