export function Field({
  id, label, type = "text", error, defaultValue, autoComplete, hint, inputMode,
}: {
  id: string; label: string; type?: string; error?: string[]; defaultValue?: string;
  autoComplete?: string; hint?: string; inputMode?: "text" | "tel" | "email";
}) {
  const adaError = !!error?.length;
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-sage-900">{label}</label>
      <input
        id={id} name={id} type={type} defaultValue={defaultValue} autoComplete={autoComplete} inputMode={inputMode}
        aria-invalid={adaError} aria-describedby={adaError ? `${id}-error` : hint ? `${id}-hint` : undefined}
        className={`mt-1 w-full rounded-xl border bg-white px-4 py-3 text-ink placeholder:text-sage-400 ${adaError ? "border-red-700" : "border-sage-300"}`}
      />
      {hint && !adaError && <p id={`${id}-hint`} className="mt-1 text-sm text-sage-700">{hint}</p>}
      {adaError && <p id={`${id}-error`} className="mt-1 text-sm text-red-800">{error![0]}</p>}
    </div>
  );
}
