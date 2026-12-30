import type { Metadata } from "next";
import type { ReactNode } from "react";
import Header from "@/components/Header";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Agro Monitor", template: "%s | Agro Monitor" },
  description: "Crop health monitoring and irrigation planning.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col bg-gray-50 text-gray-900">
        <Header />
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
          {children}
        </main>
        <footer className="border-t border-gray-200 px-4 py-4 text-center text-sm text-gray-600">
          Agro Monitor
        </footer>
      </body>
    </html>
  );
}
