import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader } from '../ui/card';
import { Avatar, AvatarFallback } from '../ui/avatar';

interface Post {
    id: number;
    content: string;
    createdAt: string;
    author: { username: string };
}

export default function PostList({ refreshKey }: { refreshKey: number }) {
    const [posts, setPosts] = useState<Post[]>([]);
    const [loading, setLoading] = useState(false);
    const [offset, setOffset] = useState(0);
    const LIMIT = 10;

    const fetchPosts = async (isNew = false) => {
        const token = localStorage.getItem('token');
        if (token) {
            const payload = JSON.parse(atob(token.split('.')[1]));
            console.log("🔍 CONTENU DU TOKEN :", payload);
        }
        console.log("--- TENTATIVE DE RÉCUPÉRATION DES POSTS ---");
        console.log("Token envoyé :", token ? token.substring(0, 15) + "..." : "AUCUN TOKEN");

        if (!token) return;

        setLoading(true);
        try {
            const currentOffset = isNew ? 0 : offset;
            const response = await fetch(`http://localhost:8080/api/posts?limit=${LIMIT}&offset=${currentOffset}`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/json'
                }
            });

            console.log("Statut HTTP (GET Posts) :", response.status);

            const rawText = await response.text();
            console.log("Réponse brute (GET Posts) :", rawText);

            if (!response.ok) throw new Error(`Erreur serveur: ${response.status}`);

            const data = JSON.parse(rawText);

            if (isNew) {
                setPosts(data);
                setOffset(LIMIT);
            } else {
                setPosts([...posts, ...data]);
                setOffset(currentOffset + LIMIT);
            }
        } catch (error) {
            console.error("❌ Erreur chargement posts :", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchPosts(true); }, [refreshKey]);

    return (
        <div className="space-y-4">
            {posts.length === 0 && !loading && <p className="text-center text-gray-500">Aucun tweet à afficher (Base de données vide ?).</p>}
            {posts.map((post) => (
                <Card key={post.id} className="w-full">
                    <CardHeader className="flex flex-row items-center gap-4 pb-2">
                        <Avatar>
                            <AvatarFallback>{post.author.username[0].toUpperCase()}</AvatarFallback>
                        </Avatar>
                        <div>
                            <span className="font-bold">@{post.author.username}</span>
                            <span className="text-gray-500 text-sm ml-2">
                                {new Date(post.createdAt).toLocaleDateString()}
                            </span>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <p className="whitespace-pre-wrap">{post.content}</p>
                    </CardContent>
                </Card>
            ))}
            {!loading && posts.length >= LIMIT && (
                <button onClick={() => fetchPosts()} className="w-full py-2 text-primary hover:underline text-sm">
                    Charger plus
                </button>
            )}
        </div>
    );
}