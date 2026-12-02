import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "ghost";

const VARIANT: Record<Variant, string> = {
  primary: "border-primary bg-primary text-on-primary hover:opacity-90",
  secondary: "border-hairline bg-card text-ink hover:border-primary",
  ghost: "border-transparent bg-transparent text-ink/70 hover:text-ink",
};

export function Btn({
  variant = "secondary",
  className = "",
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type={type}
      className={`meta-mono inline-flex min-h-9 items-center justify-center gap-2 border px-3 py-2 transition-opacity disabled:cursor-not-allowed disabled:opacity-40 ${VARIANT[variant]} ${className}`}
      {...props}
    />
  );
}

export const inputClass =
  "w-full border border-hairline bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink/40 focus:border-primary focus:outline-none";
