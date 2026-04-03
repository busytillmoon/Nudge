import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-body font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red/20 focus-visible:ring-offset-2 focus-visible:ring-offset-primary-bg disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-red text-inverse-text rounded-xl shadow-[var(--surface-shadow-sm)] hover:bg-dark-red hover:shadow-[var(--surface-shadow-md)]",
        primary:
          "bg-red text-inverse-text rounded-xl shadow-[var(--surface-shadow-sm)] hover:bg-dark-red hover:shadow-[var(--surface-shadow-md)]",
        secondary:
          "bg-secondary-card/85 backdrop-blur-sm hover:bg-secondary-bg text-primary-text rounded-xl border border-subtle-border",
        tertiary:
          "bg-transparent text-primary-text rounded-xl border border-transparent hover:bg-secondary-card/80 hover:border-subtle-border",
        dropdown:
          "control-btn rounded-full",
        destructive:
          "bg-red text-inverse-text rounded-xl shadow-[var(--surface-shadow-sm)] hover:opacity-90",
        outline:
          "bg-primary-card/80 backdrop-blur-sm text-primary-text border border-primary-border rounded-xl hover:bg-secondary-bg",
        ghost:
          "hover:bg-secondary-card/80 hover:text-primary-text rounded-xl border border-transparent hover:border-subtle-border",
        link: "text-red underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4 py-2 text-sm",
        sm: "h-10 px-4 py-2 text-sm",
        lg: "h-12 px-6 py-3 text-base",
        icon: "h-9 w-9",
        "icon-sm": "h-9 w-9",
        xs: "h-10 px-4 py-2 text-sm",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
  VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
