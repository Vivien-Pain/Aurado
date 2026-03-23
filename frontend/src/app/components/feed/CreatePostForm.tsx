import { useState, useCallback, useRef, useEffect, type ChangeEvent, type FormEvent } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Button } from '../ui/button';
import { API_URL, getAuthHeaders } from '../../../lib/api';
import { motion } from 'motion/react';
import { Loader2, Image as ImageIcon, X, AlertCircle } from 'lucide-react';

interface Props {
    onPostCreated: () => void;
    onClose: () => void;
    currentUserAvatar?: string | null;
    currentUserName?: string;
}

const getDisplayName = (name?: string): string => name || 'Utilisateur';

const getInitials = (name: string): string => {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return name.substring(0, 2).toUpperCase() || '?';
};

export default function CreatePostForm({ onPostCreated, onClose, currentUserAvatar, currentUserName }: Props) {
    const [content, setContent] = useState<string>('');
    const [mediaFile, setMediaFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [avatarError, setAvatarError] = useState(false);

    const fileInputRef = useRef<HTMLInputElement>(null);
    const MAX_CHARS = 280;

    useEffect(() => {
        return () => {
            if (previewUrl) URL.revokeObjectURL(previewUrl);
        };
    }, [previewUrl]);

    const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setMediaFile(file);
            setPreviewUrl(URL.createObjectURL(file));
        }
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const handleRemoveMedia = () => {
        setMediaFile(null);
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        setPreviewUrl(null);
    };

    const handleSubmit = useCallback(async (e?: FormEvent) => {
        if (e) e.preventDefault();
        if ((content.trim().length === 0 && !mediaFile) || content.length > MAX_CHARS) return;

        setLoading(true);
        setError(null);

        try {
            let response;
            if (mediaFile) {
                const formData = new FormData();
                formData.append('content', content);
                formData.append('media', mediaFile);
                response = await fetch(`${API_URL}/posts`, {
                    method: 'POST',
                    headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
                    body: formData
                });
            } else {
                response = await fetch(`${API_URL}/posts`, {
                    method: 'POST',
                    headers: getAuthHeaders(),
                    body: JSON.stringify({ content })
                });
            }

            if (!response.ok) throw new Error("Erreur lors de la publication.");

            setContent('');
            setMediaFile(null);
            setPreviewUrl(null);
            onClose();
            onPostCreated();
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : "Erreur réseau ou inconnue.");
        } finally {
            setLoading(false);
        }
    }, [content, mediaFile, onClose, onPostCreated]);

    const displayName = getDisplayName(currentUserName);
    const initials = getInitials(displayName);

    return (
        <motion.div initial={{ opacity: 0, y: "100%" }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: "100%" }} transition={{ type: "spring", stiffness: 300, damping: 25 }} className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-gray-900/40 backdrop-blur-sm p-4" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="create-post-title">
            <form onSubmit={handleSubmit} onClick={(e) => e.stopPropagation()} className="bg-white w-full max-w-lg rounded-3xl p-6 shadow-2xl flex flex-col h-3/4 sm:h-auto min-h-72">
                <header className="flex justify-between items-center mb-6">
                    <Button variant="ghost" type="button" onClick={onClose} className="text-gray-500">Annuler</Button>
                    <h2 id="create-post-title" className="font-bold text-lg text-gray-900 tracking-tight">Nouveau post</h2>
                    <div className="w-16"></div>
                </header>

                {error && <div className="mb-4 text-red-500 text-sm font-medium text-center bg-red-50 py-2 rounded-xl" role="alert">{error}</div>}

                <div className="flex gap-4 flex-1 overflow-y-auto pb-4">
                    <div className="relative h-fit">
                        <Avatar className="shadow-sm">
                            {currentUserAvatar && !avatarError ? (
                                <AvatarImage
                                    src={currentUserAvatar}
                                    alt={displayName}
                                    onError={() => setAvatarError(true)}
                                />
                            ) : (
                                <AvatarFallback className="bg-brand text-white">{initials}</AvatarFallback>
                            )}
                        </Avatar>
                        {avatarError && (
                            <div className="absolute -bottom-1 -right-1 bg-white rounded-full p-0.5 shadow-sm">
                                <AlertCircle size={12} className="text-red-500" />
                            </div>
                        )}
                    </div>

                    <div className="w-full flex flex-col">
                        <textarea autoFocus aria-label="Contenu de votre publication" className="w-full pt-2 text-lg text-gray-700 placeholder:text-gray-300 border-none focus:ring-0 resize-none bg-transparent outline-none min-h-24" placeholder="Partagez vos pensées..." value={content} onChange={(e) => setContent(e.target.value)} />

                        {previewUrl && (
                            <figure className="relative mt-2 mb-2 rounded-2xl overflow-hidden bg-gray-50 border border-gray-100 flex justify-center items-center m-0">
                                <Button type="button" variant="secondary" size="icon" onClick={handleRemoveMedia} className="absolute top-2 right-2 rounded-full h-8 w-8 opacity-80 hover:opacity-100 z-10" aria-label="Supprimer le média ajouté">
                                    <X size={16} aria-hidden="true" />
                                </Button>
                                {mediaFile?.type.startsWith('video/') ? <video src={previewUrl} className="max-h-60 w-full object-contain" controls /> : <img src={previewUrl} className="max-h-60 w-full object-contain" alt="Aperçu du média attaché" />}
                            </figure>
                        )}
                    </div>
                </div>

                <div className="flex justify-between items-center px-2 mb-6 border-t border-gray-100 pt-4">
                    <input type="file" accept="image/*,video/*" className="hidden" ref={fileInputRef} onChange={handleFileChange} aria-hidden="true" />
                    <Button type="button" variant="ghost" size="icon" onClick={() => fileInputRef.current?.click()} className="text-brand hover:text-brand hover:bg-brand-light rounded-full" aria-label="Joindre une image ou une vidéo">
                        <ImageIcon size={22} aria-hidden="true" />
                    </Button>
                    <span className={`text-sm ${content.length > MAX_CHARS ? 'text-red-500 font-bold' : 'text-gray-400'}`} aria-live="polite">
                        {`${content.length} / ${MAX_CHARS}`}
                    </span>
                </div>

                <Button type="submit" size="lg" disabled={loading || (content.trim().length === 0 && !mediaFile) || content.length > MAX_CHARS} className="w-full h-14 rounded-2xl text-lg font-bold shadow-lg shadow-brand/20">
                    {loading ? <Loader2 className="w-6 h-6 animate-spin" aria-hidden="true" /> : "Publier"}
                </Button>
            </form>
        </motion.div>
    );
}