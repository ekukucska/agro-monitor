"use client";

import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export default function LogoutButton() {
  const router = useRouter();

  async function handleLogout() {
    const { error } = await authClient.signOut();
    if (error) {
      alert("Logging out failed. Please try again.");
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      className="cursor-pointer hover:underline"
    >
      Log out
    </button>
  );
}
