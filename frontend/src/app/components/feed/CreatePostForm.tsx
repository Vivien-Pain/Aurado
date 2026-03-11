import { useState } from 'react';
import { Button } from '../ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';

interface Props {
    onPostCreated: () => void;
    onClose: () => void;
}

export default function CreatePostForm({ onPostCreated, onClose }: Props) {
    const [content, setContent] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const MAX_CHARS = 280;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!content.trim() || content.length > MAX_CHARS) return;

        setLoading(true);
        setError(null);

        try {
            const token = localStorage.getItem('token');
            const response = await fetch('https://mmi.unilim.fr/~pain11/SAE401/SAE401_CycleA/backend/public/index.php/api/posts', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ content })
            });

            if (!response.ok) throw new Error("Erreur lors de la publication.");

            setContent('');
            onPostCreated();
            onClose(); // Ferme le formulaire après succès
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 bg-white flex flex-col p-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
            {/* Header du formulaire */}
            <div className="flex justify-between items-center mb-10">
                <h2 className="text-3xl font-serif font-bold text-gray-800">Nouveau post</h2>
                <button onClick={onClose} className="text-gray-400 hover:text-gray-600 font-medium">
                    Annuler
                </button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col flex-grow">
                {error && <div className="text-red-500 text-sm mb-4">{error}</div>}

                {/* Zone de saisie stylisée */}
                <div className="relative bg-white border border-gray-100 shadow-[0_10px_40px_rgba(0,0,0,0.04)] rounded-[40px] p-6 mb-4 min-h-[200px] flex gap-4">
                    <Avatar className="h-10 w-10 shrink-0">
                        <AvatarImage src="https://via.placeholder.com/40" />
                        <AvatarFallback>U</AvatarFallback>
                    </Avatar>

                    <textarea
                        autoFocus
                        className="w-full pt-2 text-lg text-gray-700 placeholder:text-gray-300 border-none focus:ring-0 resize-none bg-transparent"
                        placeholder="Partagez vos pensées..."
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                    />
                </div>

                <div className="px-4 mb-8">
                    <span className="text-gray-400 text-sm">
                        {content.length} / {MAX_CHARS} caractères
                    </span>
                </div>
                <Button
                    disabled={loading || !content.trim() || content.length > MAX_CHARS}
                    type="submit"
                    className="w-full h-14 rounded-full bg-[#82a098] hover:bg-[#6f8b83] text-white text-lg font-medium shadow-lg shadow-[#82a098]/20 transition-all mt-auto mb-10"
                >
                    {loading ? "Envoi..." : "Publier"}
                </Button>
            </form>
        </div>
    );
}