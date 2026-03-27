import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "./utils";

const buttonVariants = cva(
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:pointer-events-none disabled:opacity-50",
    {
        variants: {
            variant: {
                default: "bg-brand text-white shadow hover:bg-brand/90",
                destructive: "bg-red-500 text-white shadow-sm hover:bg-red-500/90",
                outline: "border border-gray-200 bg-transparent shadow-sm hover:bg-gray-100 hover:text-black",
                secondary: "bg-brand-sand text-white shadow-sm",
                gray: "bg-gray-100 text-gray-900 shadow-sm hover:bg-gray-100/80",
                ghost: "hover:bg-gray-100 hover:text-gray-900",
                link: "text-brand underline-offset-4 hover:underline",
                amber: "bg-amber-900 text-amber-50 shadow hover:bg-amber-900/90",
                // Mise à jour ici avec le vert exact de ta maquette
                darkGreen: "bg-[#254d32] text-white shadow hover:bg-[#1b3a25]",
            },
            size: {
                default: "h-9 px-4 py-2",
                sm: "h-8 rounded-md px-3 text-xs",
                lg: "h-10 rounded-md px-8",
                icon: "h-9 w-9",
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
        return (
            <button
                className={cn(buttonVariants({ variant, size, className }))}
                ref={ref}
                {...props}
            />
        );
    }
);
Button.displayName = "Button";

export { Button, buttonVariants };