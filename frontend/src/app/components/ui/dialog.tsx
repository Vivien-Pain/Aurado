import * as React from "react";
import { XIcon } from "lucide-react";

export function Dialog({ open, onOpenChange, children }: { open?: boolean; onOpenChange?: (open: boolean) => void; children: React.ReactNode }) {
    if (!open) return null;
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="relative w-full max-w-lg rounded-lg bg-white p-6 shadow-lg">
                <button onClick={() => onOpenChange?.(false)} className="absolute right-4 top-4 rounded-sm opacity-70 transition-opacity hover:opacity-100">
                    <XIcon className="h-4 w-4" />
                </button>
                {children}
            </div>
        </div>
    );
}