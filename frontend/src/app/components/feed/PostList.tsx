import { useEffect, useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader } from '../ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Loader2 } from 'lucide-react';
import { API_URL, getAuthHeaders } from '../../../lib/api';
import { motion } from 'motion/react';

interface Post {
    id: number;
    content: string;
    createdAt: string;
    author: {
        id: number;
        displayName?: string;
        display_name?: string;
        username?: string;
        email?: string;
        avatar?: string;
    };
}

export function PostList({ refreshKey = 0, userId }: { refreshKey?: number, userId?: string }) {
    const [posts, setPosts] = useState<Post[]>([]);
    const [loading, setLoading] = useState(false);
    const [hasMore, setHasMore] = useState(true);
    const offsetRef = useRef(0);
    const LIMIT = 10;

    const navigate = useNavigate();

    const loadPosts = async (reset = false) => {
        if (loading) return;

        setLoading(true);
        try {
            if (reset) {
                offsetRef.current = 0;
            }

            let url = `${API_URL}/posts?limit=${LIMIT}&offset=${offsetRef.current}`;
            if (userId) {
                url += `&user=${userId}`;
            }

            const response = await fetch(url, {
                headers: getAuthHeaders()
            });

            if (response.ok) {
                const data = await response.json();
                if (reset) {
                    setPosts(data);
                } else {
                    setPosts(prev => [...prev, ...data]);
                }

                offsetRef.current += LIMIT;
                setHasMore(data.length === LIMIT);
            }
        } catch (error) {
            console.error("Erreur", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        setHasMore(true);
        loadPosts(true);
    }, [refreshKey, userId]);

    const observer = useRef<IntersectionObserver | null>(null);
    const lastPostElementRef = useCallback((node: HTMLDivElement) => {
        if (loading) return;
        if (observer.current) observer.current.disconnect();

        observer.current = new IntersectionObserver(entries => {
            if (entries[0].isIntersecting && hasMore) {
                loadPosts(false);
            }
        });

        if (node) observer.current.observe(node);
    }, [loading, hasMore]);

    const goToProfile = (authorId: number | undefined, e: React.MouseEvent) => {
        e.stopPropagation();
        if (authorId) {
            navigate(`/profil/${authorId}`);
        }
    };

    return (
        <div className="space-y-8">
            {posts.map((post, index) => {
                const isLastElement = posts.length === index + 1;
                const authorName = post.author.displayName || post.author.display_name || post.author.username || (post.author.email ? post.author.email.split('@')[0] : 'Utilisateur');

                return (
                    <motion.div
                        ref={isLastElement ? lastPostElementRef : null}
                        key={`${post.id}-${index}`}
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, margin: "-50px" }}
                        transition={{ duration: 0.4, delay: index < 10 ? index * 0.1 : 0 }}
                    >
                        <Card className="border-none shadow-[0_10px_30px_rgba(0,0,0,0.03)] rounded-[35px] bg-white overflow-hidden hover:bg-gray-50/50 transition-colors">
                            <CardHeader className="flex flex-row items-center gap-4 pt-6 px-6 pb-2">
                                <Avatar
                                    className="h-12 w-12 border border-gray-50 cursor-pointer hover:opacity-80 z-10"
                                    onClick={(e) => goToProfile(post.author.id, e)}
                                >
                                    <AvatarImage src={post.author.avatar || "/image/DefaultProfil.jpg"} />
                                    <AvatarFallback className="bg-brand-light text-brand font-bold">
                                        {authorName.charAt(0).toUpperCase()}
                                    </AvatarFallback>
                                </Avatar>
                                <div className="flex flex-col">
                                    <span
                                        className="font-bold text-gray-700 text-base cursor-pointer hover:underline z-10 w-fit"
                                        onClick={(e) => goToProfile(post.author.id, e)}
                                    >
                                        {authorName}
                                    </span>
                                    <span className="text-gray-400 text-xs">
                                        {new Date(post.createdAt).toLocaleString('fr-FR')}
                                    </span>
                                </div>
                            </CardHeader>

                            <div className="mx-6 border-b border-brand/10 mt-2 mb-4"></div>

                            <CardContent className="px-6 pb-8">
                                <p className="text-gray-600 leading-relaxed text-[15px] whitespace-pre-wrap">
                                    {post.content}
                                </p>
                            </CardContent>
                        </Card>
                    </motion.div>
                );
            })}

            {loading && (
                <div className="flex justify-center items-center py-4">
                    <Loader2 className="w-6 h-6 animate-spin text-brand" />
                </div>
            )}

            {!hasMore && posts.length > 0 && (
                <p className="text-center text-gray-400 text-sm pb-4">Vous avez vu toutes les publications.</p>
            )}
        </div>
    );
}