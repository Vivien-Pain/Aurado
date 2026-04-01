import { API_URL, type User } from './api';

export const getInitials = (name: string): string => {
    if (!name) return '?';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return name.substring(0, 2).toUpperCase() || '?';
};

export const getDisplayName = (name?: string | null): string => {
    if (name) return name;
    return 'Utilisateur';
};

export const getAuthorName = (author?: Partial<User>): string => {
    if (!author) return 'Utilisateur';
    return author.displayName || author.email?.split('@')[0] || 'Utilisateur';
};

export const getMediaUrl = (path?: string | null): string => {
    if (!path) return '';
    if (path.startsWith('http')) return path;
    const baseUrl = API_URL.replace(/\/api$/, '');
    return `${baseUrl}${path}`;
};