import type { ButtonHTMLAttributes, ReactNode } from "react";

export const EASE = [0.16, 1, 0.3, 1] as const;

export const inputCls =
  "w-full border border-[color:var(--theme-border)] bg-canvas px-2.5 py-1.5 text-sm text-ink outline-none transition-colors duration-200 focus:border-primary";

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="meta-mono mb-1 block text-ink/60">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-ink/55">{hint}</span>}
    </label>
  );
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ghost" | "danger";
};

export function Btn({ variant = "ghost", className = "", type = "button", ...rest }: BtnProps) {
  const tone =
    variant === "primary"
      ? "border-primary bg-primary text-on-primary hover:opacity-90"
      : variant === "danger"
        ? "border-[color:var(--theme-border)] bg-card text-danger hover:border-danger"
        : "border-[color:var(--theme-border)] bg-card text-ink hover:border-primary hover:text-primary";
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-1.5 border px-2.5 py-1.5 text-xs font-semibold transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-40 ${tone} ${className}`}
      {...rest}
    />
  );
}

export function IconBtn({
  label,
  className = "",
  type = "button",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={`inline-flex h-7 w-7 items-center justify-center border border-transparent text-ink/60 transition-colors duration-200 hover:border-[color:var(--theme-border)] hover:text-primary disabled:cursor-not-allowed disabled:opacity-30 ${className}`}
      {...rest}
    />
  );
}
