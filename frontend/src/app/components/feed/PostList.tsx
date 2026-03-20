import { useEffect, useState, useRef, useCallback } from 'react';
import { Loader2, Trash2 } from 'lucide-react';
import { API_URL, getAuthHeaders } from '../../../lib/api';
import { motion, AnimatePresence } from 'motion/react';
import PostItem from './PostItem';
import type { Post } from '../../../lib/api';

const ANIMATION_OFFSET_Y = 20;
const SPRING_STIFFNESS = 300;
const SPRING_DAMPING = 25;
const FETCH_LIMIT = 10;

export function PostList({ refreshKey = 0, userId }: { refreshKey?: number, userId?: string }) {
    const [posts, setPosts] = useState<Post[]>([]);
    const [loading, setLoading] = useState(false);
    const [hasMore, setHasMore] = useState(true);
    const [postToDelete, setPostToDelete] = useState<number | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const currentUserId = localStorage.getItem('userId');
    const offsetRef = useRef(0);
    const loadingRef = useRef(false);

    const loadPosts = useCallback(async (reset = false) => {
        if (loadingRef.current) return;

        loadingRef.current = true;
        if (reset) setLoading(true);

        try {
            if (reset) offsetRef.current = 0;

            let url = `${API_URL}/posts?limit=${FETCH_LIMIT}&offset=${offsetRef.current}`;
            if (userId) url += `&user=${userId}`;

            const response = await fetch(url, { headers: getAuthHeaders() });

            if (response.ok) {
                const fetchedData = await response.json();
                if (Array.isArray(fetchedData)) {
                    setPosts(prev => reset ? fetchedData : [...prev, ...fetchedData]);
                    offsetRef.current += FETCH_LIMIT;
                    setHasMore(fetchedData.length === FETCH_LIMIT);
                }
            }
        } catch (error) {
            console.error('Erreur chargement posts:', error);
        } finally {
            loadingRef.current = false;
            setLoading(false);
        }
    }, [userId]);

    useEffect(() => {
        loadPosts(true);
    }, [refreshKey, userId, loadPosts]);

    const observer = useRef<IntersectionObserver | null>(null);

    const lastPostElementRef = useCallback((node: HTMLDivElement | null) => {
        if (loadingRef.current) return;
        if (observer.current) observer.current.disconnect();

        if (node) {
            observer.current = new IntersectionObserver(entries => {
                if (entries[0].isIntersecting && hasMore) {
                    loadPosts(false);
                }
            });
            observer.current.observe(node);
        }
    }, [hasMore, loadPosts]);

    const confirmDelete = useCallback(async () => {
        if (!postToDelete) return;
        setIsDeleting(true);

        try {
            const response = await fetch(`${API_URL}/posts/${postToDelete}`, {
                method: 'DELETE',
                headers: getAuthHeaders()
            });

            if (response.ok || response.status === 204) {
                setPosts(prev => prev.filter(p => p.id !== postToDelete));
                setPostToDelete(null);
            }
        } catch (error) {
            console.error(error);
        } finally {
            setIsDeleting(false);
        }
    }, [postToDelete]);

    const handleLike = useCallback(async (postId: number) => {
        setPosts(prev => prev.map(p => p.id === postId ? {
            ...p,
            isLiked: !p.isLiked,
            likeCount: (p.likeCount || 0) + (p.isLiked ? -1 : 1)
        } : p));

        try {
            const response = await fetch(`${API_URL}/posts/${postId}/like`, {
                method: 'POST',
                headers: getAuthHeaders()
            });

            if (!response.ok) throw new Error('Erreur serveur');
            const result = await response.json();

            setPosts(prev => prev.map(p => p.id === postId ? {
                ...p, isLiked: result.isLiked, likeCount: result.likeCount
            } : p));
        } catch (error) {
            setPosts(prev => prev.map(p => p.id === postId ? {
                ...p,
                isLiked: !p.isLiked,
                likeCount: (p.likeCount || 0) + (p.isLiked ? -1 : 1)
            } : p));
        }
    }, []);

    return (
        <div className="space-y-8 relative">
            {posts.map((post, index) => (
                <PostItem
                    key={`post-${post.id}`}
                    post={post as any}
                    isLastElement={posts.length === index + 1}
                    lastPostElementRef={lastPostElementRef}
                    animDelay={index < FETCH_LIMIT ? index * 0.1 : 0}
                    currentUserId={currentUserId}
                    onDeleteRequest={setPostToDelete}
                    onLike={handleLike}
                    onPostUpdated={() => loadPosts(true)}
                />
            ))}

            {loading && (
                <div className="flex justify-center items-center py-4">
                    <Loader2 className="w-6 h-6 animate-spin text-brand" />
                </div>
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
                                <h3 className="text-[22px] font-bold text-gray-900 mb-2 tracking-tight">Supprimer ?</h3>
                                <p className="text-[15px] text-gray-500 leading-relaxed mb-8 px-2">Cette action est définitive.</p>
                                <div className="flex flex-col gap-3 w-full">
                                    <button onClick={confirmDelete} disabled={isDeleting} className="w-full py-4 px-4 rounded-2xl font-bold text-white bg-red-500 hover:bg-red-600 flex items-center justify-center disabled:opacity-50">
                                        {isDeleting ? <Loader2 className="w-5 h-5 animate-spin" /> : "Oui, supprimer"}
                                    </button>
                                    <button onClick={() => setPostToDelete(null)} disabled={isDeleting} className="w-full py-4 px-4 rounded-2xl font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 disabled:opacity-50">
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