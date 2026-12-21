"use client";

import { useFormStatus } from "react-dom";

export function SubmitButton({ children, menunggu }: { children: React.ReactNode; menunggu: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending}
      className="w-full rounded-full bg-sage-700 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-sage-800 disabled:cursor-not-allowed disabled:opacity-60">
      {pending ? menunggu : children}
    </button>
  );
}
