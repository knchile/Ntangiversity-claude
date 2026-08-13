"use client";

import { useState } from "react";

const METHODS: { value: string; label: string }[] = [
  { value: "mtn_momo", label: "MTN Mobile Money" },
  { value: "airtel_money", label: "Airtel Money" },
  { value: "zamtel_money", label: "Zamtel Money" },
  { value: "card", label: "Visa / Mastercard" },
];

/**
 * Payment method picker shared by course, bundle, and Pro checkout. A
 * mobile money method needs a phone number field; card doesn't — the
 * customer enters their card details on Astragate's own hosted checkout
 * page, which this app never sees. The phone field is swapped out
 * entirely (not just hidden) when card is selected, so its `required`
 * attribute never blocks a card submission — it simply isn't in the form
 * at submit time.
 *
 * Two variants match the two payment-method pickers already in use
 * elsewhere in the app: "radio" (course checkout) and "select" (Pro and
 * bundle checkout) — this component only owns the method choice + phone
 * field, so it drops into either surrounding layout unchanged.
 */
export function PaymentMethodFields({
  defaultPhone,
  variant = "radio",
}: {
  defaultPhone: string;
  variant?: "radio" | "select";
}) {
  const [method, setMethod] = useState("mtn_momo");
  const isCard = method === "card";

  return (
    <>
      {variant === "radio" ? (
        <fieldset>
          <legend className="text-sm font-medium mb-2">Payment method</legend>
          <div className="space-y-2">
            {METHODS.map((m) => (
              <label
                key={m.value}
                className="flex items-center gap-3 border border-[var(--line-strong)] rounded px-4 py-3 bg-[var(--paper-raised)] cursor-pointer has-[:checked]:border-[var(--copper)] has-[:checked]:bg-[var(--copper-soft)]"
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value={m.value}
                  checked={method === m.value}
                  onChange={() => setMethod(m.value)}
                  className="w-4 h-4"
                />
                <span className="font-semibold">{m.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ) : (
        <select
          name="paymentMethod"
          value={method}
          onChange={(e) => setMethod(e.target.value)}
          className="w-full rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2 text-sm"
        >
          {METHODS.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </select>
      )}

      {isCard ? (
        <p className="w-full text-sm text-[var(--ink-soft)] border-l-2 border-[var(--pine)] bg-[var(--pine-soft)] px-4 py-3">
          You'll enter your card details on a secure page — we never see or store your card number.
        </p>
      ) : (
        <div className={variant === "select" ? "w-full" : undefined}>
          {variant === "radio" && <label className="block text-sm font-medium mb-1">Mobile money number</label>}
          <input
            name="momoPhone"
            type="tel"
            required
            defaultValue={defaultPhone}
            placeholder={variant === "select" ? "Mobile money number" : undefined}
            className={
              variant === "radio"
                ? "w-full rounded border border-[var(--line-strong)] bg-[var(--paper-raised)] px-3 py-2"
                : "w-full rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2 text-sm"
            }
          />
        </div>
      )}
    </>
  );
}
