import { useEffect, useState, useRef, useCallback } from 'react';
import { Card, CardContent, CardHeader } from '../ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Loader2 } from 'lucide-react';

interface Post {
    id: number;
    content: string;
    createdAt: string;
    author: { username: string; avatar?: string };
}

export default function PostList({ refreshKey }: { refreshKey: number }) {
    const [posts, setPosts] = useState<Post[]>([]);
    const [loading, setLoading] = useState(false);
    const [hasMore, setHasMore] = useState(true);
    const offsetRef = useRef(0);
    const LIMIT = 10;

    // US 4.1 : Charger les posts (utilisé pour le premier chargement et l'infinite scroll)
    const loadPosts = async (reset = false) => {
        if (loading) return;
        const token = localStorage.getItem('token');
        if (!token) return;

        setLoading(true);
        try {
            if (reset) {
                offsetRef.current = 0;
            }

            const response = await fetch(`https://mmi.unilim.fr/~pain11/SAE401/SAE401_CycleA/backend/public/index.php/api/posts?limit=${LIMIT}&offset=${offsetRef.current}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (response.ok) {
                const data = await response.json();
                if (reset) {
                    setPosts(data);
                } else {
                    setPosts(prev => [...prev, ...data]);
                }

                offsetRef.current += LIMIT;
                // S'il y a moins de résultats que la limite, on a atteint la fin
                setHasMore(data.length === LIMIT);
            }
        } catch (error) {
            console.error("Erreur lors de la récupération des posts:", error);
        } finally {
            setLoading(false);
        }
    };

    // Recharger la liste depuis 0 si refreshKey change (ex: quand on publie un nouveau post)
    useEffect(() => {
        setHasMore(true);
        loadPosts(true);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [refreshKey]);

    // US 4.1 : Infinite Scroll via IntersectionObserver
    const observer = useRef<IntersectionObserver | null>(null);
    const lastPostElementRef = useCallback((node: HTMLDivElement) => {
        if (loading) return;
        if (observer.current) observer.current.disconnect();

        observer.current = new IntersectionObserver(entries => {
            if (entries[0].isIntersecting && hasMore) {
                loadPosts(false); // Charge la suite
            }
        });

        if (node) observer.current.observe(node);
    }, [loading, hasMore]);

    return (
        <div className="space-y-8">
            {posts.map((post, index) => {
                // On attache la référence (ref) uniquement au dernier élément de la liste
                const isLastElement = posts.length === index + 1;

                return (
                    <div ref={isLastElement ? lastPostElementRef : null} key={`${post.id}-${index}`}>
                        <Card className="border-none shadow-[0_10px_30px_rgba(0,0,0,0.03)] rounded-[35px] bg-white overflow-hidden">
                            <CardHeader className="flex flex-row items-center gap-4 pt-6 px-6 pb-2">
                                <Avatar className="h-12 w-12 border border-gray-50">
                                    <AvatarImage src={post.author.avatar} />
                                    <AvatarFallback className="bg-[#f0f4f3] text-[#82a098] font-bold">
                                        {post.author.username[0].toUpperCase()}
                                    </AvatarFallback>
                                </Avatar>
                                <div className="flex flex-col">
                                    <span className="font-bold text-gray-700 text-base">
                                        {post.author.username}
                                    </span>
                                    <span className="text-gray-400 text-xs">
                                        {new Date(post.createdAt).toLocaleString('fr-FR')}
                                    </span>
                                </div>
                            </CardHeader>

                            <div className="mx-6 border-b border-[#82a098]/10 mt-2 mb-4"></div>

                            <CardContent className="px-6 pb-8">
                                <p className="text-gray-600 leading-relaxed text-[15px] whitespace-pre-wrap">
                                    {post.content}
                                </p>
                            </CardContent>
                        </Card>
                    </div>
                );
            })}

            {loading && (
                <div className="flex justify-center items-center py-4">
                    <Loader2 className="w-6 h-6 animate-spin text-[#82a098]" />
                </div>
            )}

            {!hasMore && posts.length > 0 && (
                <p className="text-center text-gray-400 text-sm pb-4">Vous avez vu toutes les publications.</p>
            )}
        </div>
    );
}