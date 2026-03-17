import {useState} from 'react';
import {Avatar, AvatarFallback, AvatarImage} from '../ui/avatar';
import {API_URL, getAuthHeaders} from '../../../lib/api';
import {motion} from 'motion/react';

interface Props {
    onPostCreated: () => void;
    onClose: () => void;
}

export default function CreatePostForm({onPostCreated, onClose}: Props) {
    const [content, setContent] = useState<string>('');
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const MAX_CHARS = 280;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        // Vérification explicite pour éviter les erreurs TypeScript
        if (content.trim().length === 0 || content.length > MAX_CHARS) return;

        setLoading(true);
        setError(null);

        try {
            const response = await fetch(`${API_URL}/posts`, {
                method: 'POST',
                headers: getAuthHeaders(),
                body: JSON.stringify({content})
            });

            if (!response.ok) throw new Error("Erreur lors de la publication.");

            setContent('');
            onPostCreated();
            onClose();
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <motion.div
            initial={{opacity: 0, y: "100%"}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: "100%"}}
            transition={{type: "spring", damping: 25, stiffness: 200}}
            className="fixed inset-0 z-50 bg-white flex flex-col p-6"
        >
            <div className="flex justify-between items-center mb-10">
                <h2 className="text-3xl font-serif font-bold text-gray-800">Nouveau post</h2>
                <button type="button" onClick={onClose}
                        className="text-gray-400 hover:text-gray-600 font-medium cursor-pointer">
                    Annuler
                </button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col flex-grow">
                {error && <div className="text-red-500 text-sm mb-4">{error}</div>}
                <div
                    className="relative bg-white border border-gray-100 shadow-[0_10px_40px_rgba(0,0,0,0.04)] rounded-[40px] p-6 mb-4 min-h-[200px] flex gap-4">
                    <Avatar className="h-10 w-10 shrink-0">
                        <AvatarImage src="/image/DefaultProfil.jpg"/>
                        <AvatarFallback>U</AvatarFallback>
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
                    <span className="text-gray-400 text-sm">{`${content.length} / ${MAX_CHARS} caractères`}
                     </span>
                </div>

                <button
                    disabled={loading || content.trim().length === 0 || content.length > MAX_CHARS}
                    type="submit"
                    className="w-full h-14 rounded-full flex items-center justify-center bg-brand hover:bg-brand-hover text-white text-lg font-medium shadow-lg shadow-brand/20 transition-all duration-200 hover:scale-[1.02] active:scale-95 mt-auto mb-10 disabled:opacity-50 disabled:pointer-events-none disabled:transform-none cursor-pointer"
                >
                    {loading ? "Envoi..." : "Publier"}
                </button>
            </form>
        </motion.div>
    );
}