import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

// Returns the current session, or null. cache() means the header and the page
// share one database lookup per request.
export const getSession = cache(async () =>
  auth.api.getSession({ headers: await headers() }),
);

// For private pages: returns the session or redirects to the login page.
export async function requireSession() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  return session;
}
