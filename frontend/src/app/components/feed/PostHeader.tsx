import React, { useState } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { getAuthorName, getInitials } from '../../../lib/formatters';
import { API_URL } from '../../../lib/api';

interface PostAuthor {
    avatar?: string;
    displayName?: string;
    email?: string;
    id?: number;
}

interface PostHeaderProps {
    author: PostAuthor;
    createdAt: string;
    onProfileClick: (e: React.MouseEvent) => void;
}

export const PostHeader = ({ author, createdAt, onProfileClick }: PostHeaderProps) => {
    const [avatarError, setAvatarError] = useState(false);
    const authorName = getAuthorName(author);
    const initials = getInitials(authorName);
    const baseUrl = API_URL.replace(/\/api$/, '');

    const avatarUrl = author?.avatar
        ? (author.avatar.startsWith('http') ? author.avatar : `${baseUrl}${author.avatar}`)
        : null;

    return (
        <header className="flex items-center gap-4">
            <Avatar className="h-12 w-12 border border-gray-50 cursor-pointer hover:opacity-80 z-10" onClick={onProfileClick}>
                {avatarUrl && !avatarError ? (
                    <AvatarImage
                        src={avatarUrl}
                        alt={authorName}
                        onError={() => setAvatarError(true)}
                    />
                ) : (
                    <AvatarFallback className="bg-brand text-white font-bold text-sm">
                        {initials}
                    </AvatarFallback>
                )}
            </Avatar>
            <div className="flex flex-col">
                <span className="font-bold text-gray-700 text-base cursor-pointer hover:underline z-10 w-fit" onClick={onProfileClick}>
                    {authorName}
                </span>
                <time className="text-gray-400 text-xs">{new Date(createdAt).toLocaleString('fr-FR')}</time>
            </div>
        </header>
    );
};