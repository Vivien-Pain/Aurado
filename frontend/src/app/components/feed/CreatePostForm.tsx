import { useState, useCallback } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { API_URL, getAuthHeaders } from '../../../lib/api';
import { motion } from 'motion/react';
import { Loader2 } from 'lucide-react';

interface Props {
    onPostCreated: () => void;
    onClose: () => void;
    currentUserAvatar?: string | null;
    currentUserName?: string;
}

const getInitials = (name?: string): string => {
    if (!name) return 'U';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
        return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
};

export default function CreatePostForm({ onPostCreated, onClose, currentUserAvatar, currentUserName }: Props) {
    const [content, setContent] = useState<string>('');
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const MAX_CHARS = 280;

    const handleSubmit = useCallback(async () => {
        if (content.trim().length === 0 || content.length > MAX_CHARS) return;

        setLoading(true);
        setError(null);

        try {
            const response = await fetch(`${API_URL}/posts`, {
                method: 'POST',
                headers: getAuthHeaders(),
                body: JSON.stringify({ content })
            });

            if (!response.ok) {
                throw new Error("Erreur lors de la publication.");
            }

            setContent('');
            onClose();
            onPostCreated();
        } catch (err: unknown) {
            if (err instanceof Error) {
                setError(err.message);
            } else {
                setError("Erreur réseau ou inconnue.");
            }
        } finally {
            setLoading(false);
        }
    }, [content, onClose, onPostCreated]);

    return (
        <motion.div
            initial={{ opacity: 0, y: "100%" }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: "100%" }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-gray-900/40 backdrop-blur-sm p-4"
            onClick={onClose}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="bg-white w-full max-w-lg rounded-[32px] p-6 shadow-2xl flex flex-col h-[60vh] sm:h-auto min-h-[300px]"
            >
                <div className="flex justify-between items-center mb-6">
                    <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-700 font-medium">
                        Annuler
                    </button>
                    <span className="font-bold text-lg text-gray-900 tracking-tight">Nouveau post</span>
                    <div className="w-16"></div>
                </div>

                {error && <div className="mb-4 text-red-500 text-sm font-medium text-center bg-red-50 py-2 rounded-xl">{error}</div>}

                <div className="flex gap-4 flex-1">
                    <Avatar className="h-10 w-10 shrink-0 border border-gray-100 shadow-sm">
                        {currentUserAvatar ? (
                            <AvatarImage src={currentUserAvatar} />
                        ) : (
                            <AvatarFallback className="bg-brand-light text-brand font-bold">
                                {getInitials(currentUserName)}
                            </AvatarFallback>
                        )}
                    </Avatar>

                    <textarea
                        autoFocus
                        className="w-full pt-2 text-lg text-gray-700 placeholder:text-gray-300 border-none focus:ring-0 resize-none bg-transparent outline-none"
                        placeholder="Partagez vos pensées..."
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                    />
                </div>

                <div className="px-4 mb-8">
                    <span className={`text-sm ${content.length > MAX_CHARS ? 'text-red-500 font-bold' : 'text-gray-400'}`}>
                        {`${content.length} / ${MAX_CHARS} caractères`}
                    </span>
                </div>

                <button
                    onClick={handleSubmit}
                    disabled={loading || content.trim().length === 0 || content.length > MAX_CHARS}
                    type="button"
                    className="w-full h-14 rounded-2xl flex items-center justify-center bg-brand hover:bg-brand/90 text-white text-lg font-bold shadow-lg shadow-brand/20 transition-all active:scale-95 mt-auto disabled:opacity-50 disabled:active:scale-100"
                >
                    {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : "Publier"}
                </button>
            </div>
        </motion.div>
    );
}