import React from 'react';
import { Input } from '../ui/input';
import { Eye } from 'lucide-react';

interface FormFieldProps {
    label: string;
    icon: React.ReactNode;
    type?: string;
    placeholder: string;
    value: string;
    onChange: (value: string) => void;
    showPassword?: boolean;
    onTogglePassword?: () => void;
    children?: React.ReactNode;
}

export function FormField({ label, icon, type = 'text', placeholder, value, onChange, showPassword, onTogglePassword, children }: FormFieldProps) {
    return (
        <label className="relative block">
            <span className="absolute -top-2.5 left-4 bg-white px-2 text-xs text-gray-400 z-10">{label}</span>
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" aria-hidden="true">{icon}</span>
            <Input
                required
                type={type}
                placeholder={placeholder}
                className="pl-11 h-12 rounded-2xl"
                value={value}
                onChange={(e) => onChange(e.target.value)}
            />
            {onTogglePassword && (
                <button
                    type="button"
                    onClick={onTogglePassword}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                >
                    <Eye className="w-4 h-4" aria-hidden="true" />
                </button>
            )}
            {children}
        </label>
    );
}