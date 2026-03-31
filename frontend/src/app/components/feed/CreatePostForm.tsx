import { useState, useCallback, useRef, useEffect, type ChangeEvent, type FormEvent } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Button } from '../ui/button';
import { createPost, API_URL } from '../../../lib/api';
import { getDisplayName, getInitials } from '../../../lib/formatters';
import { motion } from 'motion/react';
import { Loader2, Image as ImageIcon, X, Lock } from 'lucide-react';

interface Props {
    onPostCreated: () => void;
    onClose: () => void;
    currentUserAvatar?: string | null;
    currentUserName?: string;
}

export default function CreatePostForm({ onPostCreated, onClose, currentUserAvatar, currentUserName }: Props) {
    const [content, setContent] = useState<string>('');
    const [mediaFiles, setMediaFiles] = useState<File[]>([]);
    const [previewUrls, setPreviewUrls] = useState<string[]>([]);
    const [isLocked, setIsLocked] = useState<boolean>(false);
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const MAX_CHARS = 280;
    const baseUrl = API_URL.replace(/\/api$/, '');

    useEffect(() => {
        return () => {
            previewUrls.forEach(url => URL.revokeObjectURL(url));
        };
    }, [previewUrls]);

    const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            const filesArray = Array.from(e.target.files);
            setMediaFiles(prev => [...prev, ...filesArray]);

            const newPreviews = filesArray.map(file => URL.createObjectURL(file));
            setPreviewUrls(prev => [...prev, ...newPreviews]);
        }
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const handleRemoveMedia = (indexToRemove: number) => {
        setMediaFiles(prev => prev.filter((_, index) => index !== indexToRemove));
        setPreviewUrls(prev => {
            const urlToRevoke = prev[indexToRemove];
            if (urlToRevoke) URL.revokeObjectURL(urlToRevoke);
            return prev.filter((_, index) => index !== indexToRemove);
        });
    };

    const handleSubmit = useCallback(async (e?: FormEvent) => {
        if (e) e.preventDefault();
        if ((content.trim().length === 0 && mediaFiles.length === 0) || content.length > MAX_CHARS) return;

        setLoading(true);
        setError(null);

        try {
            if (mediaFiles.length > 0) {
                const formData = new FormData();
                formData.append('content', content);
                mediaFiles.forEach(file => formData.append('media[]', file));
                if (isLocked) formData.append('isLocked', 'true');
                await createPost(formData);
            } else {
                await createPost(content, undefined, isLocked);
            }

            setContent('');
            setMediaFiles([]);
            setPreviewUrls([]);
            setIsLocked(false);
            onClose();
            onPostCreated();
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : "Erreur réseau ou inconnue.");
        } finally {
            setLoading(false);
        }
    }, [content, mediaFiles, isLocked, onClose, onPostCreated]);

    return (
        <motion.div initial={{ opacity: 0, y: "100%" }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: "100%" }} transition={{ type: "spring", stiffness: 300, damping: 25 }} className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-gray-900/40 backdrop-blur-sm p-4" onClick={onClose}>
            <form onSubmit={handleSubmit} onClick={(e) => e.stopPropagation()} className="bg-white w-full max-w-lg rounded-3xl p-6 shadow-2xl flex flex-col max-h-[90vh]">
                <header className="flex justify-between items-center mb-6">
                    <Button variant="ghost" type="button" onClick={onClose} className="text-gray-500">Annuler</Button>
                    <h2 className="font-bold text-lg text-gray-900 tracking-tight">Nouveau post</h2>
                    <div className="w-16"></div>
                </header>

                {error && <div className="mb-4 text-red-500 text-sm font-medium text-center bg-red-50 py-2 rounded-xl">{error}</div>}

                <div className="flex gap-4 flex-1 overflow-y-auto pb-4">
                    <Avatar className="shadow-sm">
                        {currentUserAvatar && (
                            <AvatarImage src={currentUserAvatar.startsWith('http') ? currentUserAvatar : `${baseUrl}${currentUserAvatar}`} alt={getDisplayName(currentUserName)} />
                        )}
                        <AvatarFallback className="bg-brand text-white">{getInitials(getDisplayName(currentUserName))}</AvatarFallback>
                    </Avatar>

                    <div className="w-full flex flex-col">
                        <textarea autoFocus className="w-full pt-2 text-lg text-gray-700 placeholder:text-gray-300 border-none focus:ring-0 resize-none bg-transparent outline-none min-h-24" placeholder="Partagez vos pensées..." value={content} onChange={(e) => setContent(e.target.value)} />

                        {previewUrls.length > 0 && (
                            <div className={`mt-2 mb-2 grid gap-2 ${previewUrls.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                                {previewUrls.map((url, index) => (
                                    <div key={index} className="relative rounded-2xl overflow-hidden bg-gray-50 border border-gray-100 flex justify-center items-center">
                                        <Button type="button" variant="gray" size="icon" onClick={() => handleRemoveMedia(index)} className="absolute top-2 right-2 rounded-full h-8 w-8 opacity-80 hover:opacity-100 z-10">
                                            <X size={16} />
                                        </Button>
                                        {mediaFiles[index]?.type.startsWith('video/') ? (
                                            <video src={url} className="max-h-60 w-full object-cover" controls />
                                        ) : (
                                            <img src={url} className="max-h-60 w-full object-cover" alt={`Aperçu ${index}`} />
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                <div className="flex justify-between items-center px-2 mb-4 border-t border-gray-100 pt-4">
                    <div className="flex gap-2 items-center">
                        <input type="file" multiple accept="image/*,video/*" className="hidden" ref={fileInputRef} onChange={handleFileChange} />
                        <Button type="button" variant="ghost" size="icon" onClick={() => fileInputRef.current?.click()} className="text-brand hover:text-brand hover:bg-brand-light rounded-full">
                            <ImageIcon size={22} />
                        </Button>
                        <button type="button" onClick={() => setIsLocked(!isLocked)} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${isLocked ? 'bg-amber-100 text-amber-700' : 'text-gray-500 hover:bg-gray-100'}`}>
                            <Lock size={16} />
                            {isLocked ? 'Réponses verrouillées' : 'Verrouiller'}
                        </button>
                    </div>
                    <span className={`text-sm ${content.length > MAX_CHARS ? 'text-red-500 font-bold' : 'text-gray-400'}`}>
                        {`${content.length} / ${MAX_CHARS}`}
                    </span>
                </div>

                <Button type="submit" size="lg" disabled={loading || (content.trim().length === 0 && mediaFiles.length === 0) || content.length > MAX_CHARS} className="w-full h-14 rounded-2xl text-lg font-bold shadow-lg shadow-brand/20">
                    {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : "Publier"}
                </Button>
            </form>
        </motion.div>
    );
}