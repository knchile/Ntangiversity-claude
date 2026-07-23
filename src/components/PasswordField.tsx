"use client";

import { useState } from "react";

/**
 * The one piece of client-side JS in the app — a pure progressive
 * enhancement (a plain password input still works with JS disabled).
 * Toggling type="password"/"text" can't be done with CSS alone.
 */
export function PasswordField({
  name,
  required,
  minLength,
  placeholder,
  autoComplete,
}: {
  name: string;
  required?: boolean;
  minLength?: number;
  placeholder?: string;
  autoComplete?: string;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <input
        name={name}
        required={required}
        minLength={minLength}
        placeholder={placeholder}
        autoComplete={autoComplete}
        type={visible ? "text" : "password"}
        className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] pl-3 pr-16 py-2"
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        className="absolute right-2 top-1/2 -translate-y-1/2 text-xs font-semibold text-[var(--copper-strong)]"
      >
        {visible ? "Hide" : "Show"}
      </button>
    </div>
  );
}
