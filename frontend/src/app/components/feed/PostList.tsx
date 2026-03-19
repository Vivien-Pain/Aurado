import { useEffect, useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader } from '../ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Loader2, Trash2, MoreHorizontal, Heart } from 'lucide-react';
import { API_URL, getAuthHeaders } from '../../../lib/api';
import { motion, AnimatePresence } from 'motion/react';

const ANIMATION_OFFSET_Y = 20;
const SPRING_STIFFNESS = 300;
const SPRING_DAMPING = 25;
const FETCH_LIMIT = 10;

interface Author {
    id: number;
    displayName?: string;
    display_name?: string;
    username?: string;
    email?: string;
    avatar?: string;
}

interface Post {
    id: number;
    content: string;
    createdAt: string;
    likeCount: number;
    isLiked: boolean;
    author: Author;
}

const getAuthorName = (author?: Author): string => {
    if (!author) return 'Utilisateur';
    if (author.displayName) return author.displayName;
    if (author.display_name) return author.display_name;
    if (author.username) return author.username;
    if (author.email) return author.email.split('@')[0];
    return 'Utilisateur';
};

export function PostList({ refreshKey = 0, userId }: { refreshKey?: number, userId?: string }) {
    const [posts, setPosts] = useState<Post[]>([]);
    const [loading, setLoading] = useState(false);
    const [hasMore, setHasMore] = useState(true);

    const [openActionMenuId, setOpenActionMenuId] = useState<number | null>(null);
    const [postToDelete, setPostToDelete] = useState<number | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const currentUserId = localStorage.getItem('userId');
    const offsetRef = useRef(0);
    const navigate = useNavigate();

    useEffect(() => {
        const handleClickOutside = () => setOpenActionMenuId(null);
        document.addEventListener('click', handleClickOutside);
        return () => document.removeEventListener('click', handleClickOutside);
    }, []);

    const loadPosts = async (reset = false) => {
        if (loading) return;

        setLoading(true);
        try {
            if (reset) {
                offsetRef.current = 0;
            }

            let url = `${API_URL}/posts?limit=${FETCH_LIMIT}&offset=${offsetRef.current}`;
            if (userId) {
                url += `&user=${userId}`;
            }

            const response = await fetch(url, {
                headers: getAuthHeaders()
            });

            if (response.ok) {
                const fetchedData = await response.json();

                if (Array.isArray(fetchedData)) {
                    if (reset) {
                        setPosts(fetchedData);
                    } else {
                        setPosts(prev => [...prev, ...fetchedData]);
                    }
                    offsetRef.current += FETCH_LIMIT;
                    setHasMore(fetchedData.length === FETCH_LIMIT);
                }
            }
        } catch (error) {
            console.error('Erreur de chargement des posts:', error);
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

    const toggleActionMenu = (postId: number, e: React.MouseEvent) => {
        e.stopPropagation();
        setOpenActionMenuId(prevId => prevId === postId ? null : postId);
    };

    const handleDeleteClick = (postId: number, e: React.MouseEvent) => {
        e.stopPropagation();
        setOpenActionMenuId(null);
        setPostToDelete(postId);
    };

    const confirmDelete = async () => {
        if (!postToDelete) return;
        setIsDeleting(true);

        try {
            const response = await fetch(`${API_URL}/posts/${postToDelete}`, {
                method: 'DELETE',
                headers: getAuthHeaders()
            });

            if (response.ok || response.status === 204) {
                setPosts(prevPosts => prevPosts.filter(post => post.id !== postToDelete));
                setPostToDelete(null);
            }
        } catch (error) {
            console.error('Erreur réseau', error);
        } finally {
            setIsDeleting(false);
        }
    };

    const handleLike = async (postId: number, e: React.MouseEvent) => {
        e.stopPropagation();

        setPosts(prevPosts => prevPosts.map(post => {
            if (post.id === postId) {
                return {
                    ...post,
                    isLiked: !post.isLiked,
                    likeCount: post.isLiked ? Math.max(0, post.likeCount - 1) : post.likeCount + 1
                };
            }
            return post;
        }));

        try {
            const response = await fetch(`${API_URL}/posts/${postId}/like`, {
                method: 'POST',
                headers: getAuthHeaders()
            });

            if (!response.ok) throw new Error('Erreur serveur lors du like');

            const result = await response.json();

            setPosts(prevPosts => prevPosts.map(post => {
                if (post.id === postId) {
                    return { ...post, isLiked: result.isLiked, likeCount: result.likeCount };
                }
                return post;
            }));

        } catch (error) {
            console.error('Erreur lors de l\'action Like', error);
            setPosts(prevPosts => prevPosts.map(post => {
                if (post.id === postId) {
                    return {
                        ...post,
                        isLiked: !post.isLiked,
                        likeCount: post.isLiked ? post.likeCount - 1 : post.likeCount + 1
                    };
                }
                return post;
            }));
        }
    };

    return (
        <div className="space-y-8 relative">
            {posts.map((post, index) => {
                const isLastElement = posts.length === index + 1;
                const authorName = getAuthorName(post.author);
                const isOwnPost = currentUserId === String(post.author?.id);

                const animDelay = index < FETCH_LIMIT ? index * 0.1 : 0;

                return (
                    <motion.div
                        ref={isLastElement ? lastPostElementRef : null}
                        key={`post-${post.id}`}
                        initial={{ opacity: 0, y: ANIMATION_OFFSET_Y }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, margin: "-50px" }}
                        transition={{ duration: 0.4, delay: animDelay }}
                    >
                        <Card className={
                            "border-none shadow-[0_10px_30px_rgba(0,0,0,0.03)] " +
                            "rounded-[35px] bg-white overflow-hidden hover:bg-gray-50/50 transition-colors"
                        }>
                            <CardHeader className="flex flex-row items-start justify-between gap-4 pt-6 px-6 pb-2">
                                <div className="flex items-center gap-4">
                                    <Avatar
                                        className="h-12 w-12 border border-gray-50 cursor-pointer hover:opacity-80 z-10"
                                        onClick={(e) => goToProfile(post.author?.id, e)}
                                    >
                                        <AvatarImage src={post.author?.avatar || "/image/DefaultProfil.png"} />
                                        <AvatarFallback className="bg-brand-light text-brand font-bold">
                                            {authorName.charAt(0).toUpperCase()}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div className="flex flex-col">
                                        <span
                                            className="font-bold text-gray-700 text-base cursor-pointer hover:underline z-10 w-fit"
                                            onClick={(e) => goToProfile(post.author?.id, e)}
                                        >
                                            {authorName}
                                        </span>
                                        <span className="text-gray-400 text-xs">
                                            {new Date(post.createdAt).toLocaleString('fr-FR')}
                                        </span>
                                    </div>
                                </div>

                                <div className="flex items-center gap-1">
                                    <motion.button
                                        whileTap={{ scale: 0.85 }}
                                        onClick={(e) => handleLike(post.id, e)}
                                        className={`flex items-center gap-1.5 transition-colors group px-2 py-1 rounded-full ${
                                            post.isLiked ? 'text-brand' : 'text-gray-400 hover:text-brand'
                                        }`}
                                    >
                                        <div className={`p-1.5 rounded-full transition-colors ${
                                            post.isLiked ? 'bg-brand-light text-brand' : 'bg-transparent group-hover:bg-brand-light group-hover:text-brand'
                                        }`}>
                                            <Heart
                                                size={20}
                                                className="transition-all duration-300"
                                                fill={post.isLiked ? 'currentColor' : 'transparent'}
                                            />
                                        </div>
                                        <span className={`text-sm font-semibold pr-1 ${
                                            post.isLiked ? 'text-brand' : 'text-gray-500 group-hover:text-brand'
                                        }`}>
                                            {post.likeCount > 0 ? post.likeCount : ''}
                                        </span>
                                    </motion.button>

                                    {isOwnPost && (
                                        <div className="relative">
                                            <button
                                                onClick={(e) => toggleActionMenu(post.id, e)}
                                                className="p-2 text-gray-400 hover:text-brand hover:bg-brand-light rounded-full transition-all"
                                            >
                                                <MoreHorizontal size={20} />
                                            </button>

                                            <AnimatePresence>
                                                {openActionMenuId === post.id && (
                                                    <motion.div
                                                        initial={{ opacity: 0, scale: 0.95, y: -10 }}
                                                        animate={{ opacity: 1, scale: 1, y: 0 }}
                                                        exit={{ opacity: 0, scale: 0.95, y: -10 }}
                                                        transition={{ duration: 0.15 }}
                                                        onClick={(e) => e.stopPropagation()}
                                                        className="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-50 overflow-hidden"
                                                    >
                                                        <button
                                                            onClick={(e) => handleDeleteClick(post.id, e)}
                                                            className="w-full flex items-center gap-3 px-4 py-3 text-sm text-red-600 hover:bg-red-50 transition-colors text-left"
                                                        >
                                                            <Trash2 size={18} />
                                                            <span className="font-medium">Supprimer</span>
                                                        </button>
                                                    </motion.div>
                                                )}
                                            </AnimatePresence>
                                        </div>
                                    )}
                                </div>
                            </CardHeader>

                            <div className="mx-6 border-b border-brand/10 mt-1 mb-4"></div>

                            <CardContent className="px-6 pb-6">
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

            <AnimatePresence>
                {postToDelete && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-gray-900/30 backdrop-blur-sm">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: ANIMATION_OFFSET_Y }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: ANIMATION_OFFSET_Y }}
                            transition={{ type: "spring", stiffness: SPRING_STIFFNESS, damping: SPRING_DAMPING }}
                            className="bg-white rounded-[32px] p-8 w-full max-w-[340px] shadow-2xl relative"
                        >
                            <div className="flex flex-col items-center text-center">
                                <div className="w-16 h-16 mb-5 bg-red-50 text-red-500 rounded-full flex items-center justify-center">
                                    <Trash2 size={28} strokeWidth={1.5} />
                                </div>

                                <h3 className="text-[22px] font-bold text-gray-900 mb-2 tracking-tight">
                                    Supprimer la publication ?
                                </h3>
                                <p className="text-[15px] text-gray-500 leading-relaxed mb-8 px-2">
                                    Cette action est définitive. Votre publication disparaîtra de votre profil et du fil d'actualité.
                                </p>

                                <div className="flex flex-col gap-3 w-full">
                                    <button
                                        onClick={confirmDelete}
                                        disabled={isDeleting}
                                        className={
                                            "w-full py-4 px-4 rounded-2xl font-bold text-white bg-red-500 " +
                                            "hover:bg-red-600 transition-colors flex items-center justify-center disabled:opacity-50"
                                        }
                                    >
                                        {isDeleting ? <Loader2 className="w-5 h-5 animate-spin" /> : "Oui, supprimer"}
                                    </button>
                                    <button
                                        onClick={() => setPostToDelete(null)}
                                        disabled={isDeleting}
                                        className={
                                            "w-full py-4 px-4 rounded-2xl font-semibold text-gray-700 bg-gray-100 " +
                                            "hover:bg-gray-200 transition-colors disabled:opacity-50"
                                        }
                                    >
                                        Annuler
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}