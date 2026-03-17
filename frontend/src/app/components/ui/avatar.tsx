import * as React from "react";

export function Avatar({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
    return <div className={`relative flex size-10 shrink-0 overflow-hidden rounded-full ${className || ""}`} {...props} />;
}

export function AvatarImage({ className, ...props }: React.ImgHTMLAttributes<HTMLImageElement>) {
    return <img className={`aspect-square size-full object-cover ${className || ""}`} {...props} />;
}

export function AvatarFallback({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
    return <div className={`flex size-full items-center justify-center rounded-full bg-gray-100 font-medium ${className || ""}`} {...props} />;
}