import * as React from "react";

export function Input({ className, type, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
    return (
        <input
            type={type}
            className={`flex h-9 w-full min-w-0 rounded-md border border-gray-200 bg-white px-3 py-1 text-base outline-none transition-colors placeholder:text-gray-400 focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/50 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm ${className || ""}`}
            {...props}
        />
    );
}