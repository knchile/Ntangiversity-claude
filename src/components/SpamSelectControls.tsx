"use client";

/** "Select all" toggle for the spam-cleanup table — flips every checkbox in the given form. */
export function SelectAllCheckbox({ formId }: { formId: string }) {
  return (
    <input
      type="checkbox"
      aria-label="Select all"
      onChange={(e) => {
        const form = document.getElementById(formId);
        form?.querySelectorAll<HTMLInputElement>('input[name="userId"]').forEach((box) => {
          box.checked = e.currentTarget.checked;
        });
      }}
    />
  );
}

/** Submit button that asks for confirmation first — these deletes cannot be undone. */
export function ConfirmSubmitButton({
  message,
  form,
  children,
}: {
  message: string;
  form?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="submit"
      form={form}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
      className="bg-[var(--crit)] hover:opacity-90 text-white font-semibold rounded px-4 py-2.5 text-sm"
    >
      {children}
    </button>
  );
}
