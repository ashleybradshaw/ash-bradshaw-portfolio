"use client";

import { ErrorScreen } from "@/components/ErrorScreen";
import "./globals.css";

export default function GlobalError({
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <html lang="en-GB">
      <body className="bg-cream-1 text-brand-blue antialiased">
        <ErrorScreen onReload={() => retry()} />
      </body>
    </html>
  );
}
