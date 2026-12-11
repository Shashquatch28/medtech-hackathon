import * as React from "react";
import { Slot } from "radix-ui";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/**
 * Hierarchy (one primary per view):
 *   primary   – the single main action of the view (teal)
 *   secondary – supporting actions (white, 1px border)
 *   ghost     – tertiary / low-emphasis actions
 * Clinical-state actions only:
 *   danger    – blocked / referable context (retake photo)
 *   defer     – inside the defer banner (route to specialist)
 */
const buttonVariants = cva(
  "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium transition-[background-color,border-color,color,box-shadow] duration-150 ease-(--ease-clinical) disabled:pointer-events-none disabled:opacity-45 aria-disabled:pointer-events-none aria-disabled:opacity-45 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-primary text-white shadow-xs hover:bg-primary-hover active:bg-primary-active",
        secondary: "border border-line-strong bg-surface text-ink shadow-xs hover:border-subtle/40 hover:bg-surface-2 active:bg-surface-3",
        ghost: "text-muted hover:bg-surface-2 hover:text-ink active:bg-surface-3",
        danger: "bg-sev-4 text-white shadow-xs hover:bg-danger-solid active:bg-danger-active",
        defer: "bg-defer text-white shadow-xs hover:bg-defer-hover active:bg-defer-active",
      },
      size: {
        sm: "h-8 px-3 text-caption font-medium",
        md: "h-9 px-3.5 text-body",
        lg: "h-11 px-5 text-body",
        icon: "size-9",
        "icon-sm": "size-8",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export function Button({ className, variant, size, asChild, type, ...props }: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button";
  return <Comp className={cn(buttonVariants({ variant, size }), className)} type={asChild ? undefined : (type ?? "button")} {...props} />;
}
export { buttonVariants };
