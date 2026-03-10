import { useState } from 'react';
import { Button } from '../ui/button';
import { Card, CardContent } from '../ui/card';

export default function CreatePostForm({ onPostCreated }: { onPostCreated: () => void }) {
    const [content, setContent] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const MAX_CHARS = 280;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (content.length === 0 || content.length > MAX_CHARS) return;

        setLoading(true);
        setError(null);

        try {
            const token = localStorage.getItem('token');
            console.log("--- TENTATIVE DE CRÉATION D'UN POST ---");
            console.log("Contenu :", content);

            const response = await fetch('http://localhost:8080/api/posts', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ content })
            });

            console.log("Statut HTTP (POST) :", response.status);

            const rawText = await response.text();
            console.log("Réponse brute (POST) :", rawText);

            if (!response.ok) {
                let errorMsg = "Erreur inconnue";
                try {
                    const data = JSON.parse(rawText);
                    errorMsg = data.errors?.[0] || data.message || "Erreur lors de la publication.";
                } catch(e) {}
                throw new Error(errorMsg);
            }

            setContent('');
            onPostCreated();
            alert("Tweet publié !");
        } catch (err: any) {
            console.error("❌ Erreur création post :", err.message);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <Card className="mb-6">
            <CardContent className="pt-4">
                <form onSubmit={handleSubmit} className="space-y-4">
                    {error && <div className="text-red-500 text-sm font-bold">{error}</div>}

                    <textarea
                        className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-primary focus:outline-none resize-none"
                        rows={3}
                        placeholder="Quoi de neuf ?"
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                    />

                    <div className="flex items-center justify-between">
                        <span className={`text-sm ${content.length > MAX_CHARS ? 'text-red-500 font-bold' : 'text-gray-500'}`}>
                            {content.length} / {MAX_CHARS}
                        </span>

                        <Button
                            disabled={loading || content.length === 0 || content.length > MAX_CHARS}
                            type="submit"
                        >
                            {loading ? "Envoi..." : "Publier"}
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}