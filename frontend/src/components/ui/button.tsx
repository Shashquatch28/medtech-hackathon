import * as React from "react";
import { Slot } from "radix-ui";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-lg font-semibold transition-[background-color,border-color,color,box-shadow,transform] duration-200 ease-(--ease-clinical) active:translate-y-px disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary:
          "bg-teal-700 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.16),0_1px_2px_rgb(11_31_51/0.25)] hover:bg-teal-800 hover:shadow-[inset_0_1px_0_rgb(255_255_255/0.16),0_6px_16px_-4px_rgb(15_118_110/0.5)]",
        secondary: "bg-teal-50 text-teal-800 hover:bg-teal-100",
        outline: "border border-line-strong bg-white text-ink shadow-xs hover:border-faint hover:bg-surface-2",
        ghost: "text-ink hover:bg-surface-2",
        danger: "bg-sev-4 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.16)] hover:bg-danger",
        amber: "bg-defer-fg text-white hover:bg-ink",
        ink: "bg-ink text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.1)] hover:bg-ink-2",
        light: "bg-white text-ink shadow-[0_1px_2px_rgb(0_0_0/0.2)] hover:bg-teal-50",
        glass: "border border-white/20 bg-white/10 text-white backdrop-blur hover:bg-white/15",
      },
      size: {
        xs: "h-7 rounded-md px-2.5 text-xs [&_svg]:size-3.5",
        sm: "h-8 px-3 text-xs",
        md: "h-10 px-4 text-sm",
        lg: "h-12 px-5 text-[15px]",
        xl: "h-14 w-full px-6 text-base",
        icon: "size-10",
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
