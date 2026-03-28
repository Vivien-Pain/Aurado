import { useEffect, useState, useRef, useCallback } from 'react';
import { Loader2, AlertTriangle } from 'lucide-react';
import { fetchPosts, deletePost, type Post } from '../../../lib/api';
import { useAuth } from '../../../lib/AuthContext';
import { Button } from '../ui/button';
import { motion, AnimatePresence } from 'motion/react';
import PostItem from './PostItem';

const ANIMATION_OFFSET_Y = 20;
const SPRING_STIFFNESS = 300;
const SPRING_DAMPING = 25;
const FETCH_LIMIT = 10;

interface PostListProps {
    refreshKey?: number;
    userId?: string;
    feedType?: 'global' | 'following';
    searchParams?: { q?: string; type?: string; date?: string }; // <-- AJOUT ICI
}

export function PostList({ refreshKey = 0, userId, feedType = 'global', searchParams }: PostListProps) {
    const { userId: currentUserId } = useAuth();

    const [posts, setPosts] = useState<Post[]>([]);
    const [loading, setLoading] = useState(false);
    const [hasMore, setHasMore] = useState(true);
    const [postToDelete, setPostToDelete] = useState<number | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const offsetRef = useRef(0);
    const loadingRef = useRef(false);

    const loadPosts = useCallback(async (reset = false) => {
        if (loadingRef.current) return;
        loadingRef.current = true;
        setLoading(true);
        try {
            if (reset) offsetRef.current = 0;

            // ON PASSE LES PARAMÈTRES DE RECHERCHE À FETCH POSTS
            const fetchedData = await fetchPosts(
                FETCH_LIMIT,
                offsetRef.current,
                feedType,
                userId,
                searchParams?.q,
                searchParams?.type,
                searchParams?.date
            );

            if (Array.isArray(fetchedData)) {
                setPosts(prev => reset ? fetchedData : [...prev, ...fetchedData]);
                offsetRef.current += FETCH_LIMIT;
                setHasMore(fetchedData.length === FETCH_LIMIT);
            }
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
            loadingRef.current = false;
        }
    }, [userId, feedType, searchParams]); // <-- AJOUT DE SEARCHPARAMS DANS LES DÉPENDANCES

    useEffect(() => {
        setHasMore(true);
        loadPosts(true);
    }, [refreshKey, userId, feedType, searchParams, loadPosts]);

// Reste du code de PostList inchangé (IntersectionObserver, confirmDelete, etc.) ...
// [Copier/Coller le reste du fichier PostList.tsx que tu m'as envoyé]
    const observer = useRef<IntersectionObserver | null>(null);

    const lastPostElementRef = useCallback((node: HTMLDivElement | null) => {
        if (loading) return;
        if (observer.current) observer.current.disconnect();

        if (node) {
            observer.current = new IntersectionObserver(entries => {
                if (entries[0].isIntersecting && hasMore) {
                    loadPosts(false);
                }
            });
            observer.current.observe(node);
        }
    }, [loading, hasMore, loadPosts]);

    const confirmDelete = async () => {
        if (!postToDelete) return;
        setIsDeleting(true);

        try {
            await deletePost(postToDelete);
            setPosts(prev => prev.filter(p => p.id !== postToDelete));
            setPostToDelete(null);
        } catch (error) {
            console.error(error);
        } finally {
            setIsDeleting(false);
        }
    };

    const handlePinToggle = useCallback((toggledPostId: number, isPinned: boolean) => {
        setPosts(prevPosts => {
            const targetPost = prevPosts.find(p => p.id === toggledPostId);
            if (!targetPost) return prevPosts;

            const updatedPosts = prevPosts.map(p => {
                if (p.id === toggledPostId) {
                    return { ...p, isPinned };
                }
                if (isPinned && p.author.id === targetPost.author.id) {
                    return { ...p, isPinned: false };
                }
                return p;
            });

            return updatedPosts.sort((a, b) => {
                if (a.isPinned && !b.isPinned) return -1;
                if (!a.isPinned && b.isPinned) return 1;
                return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
            });
        });
    }, []);

    return (
        <section className="space-y-8 relative" aria-label="Liste des publications">
            <AnimatePresence>
                {posts.map((post, index) => (
                    <motion.div
                        key={`post-${post.id}`}
                        layout
                        initial={{ opacity: 0, y: ANIMATION_OFFSET_Y }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                    >
                        <PostItem
                            post={post}
                            isLastElement={posts.length === index + 1}
                            lastPostElementRef={lastPostElementRef}
                            animDelay={0}
                            currentUserId={currentUserId}
                            onDeleteRequest={setPostToDelete}
                            onLike={() => {}}
                            onPinToggle={handlePinToggle}
                            onRetweetSuccess={(newPost) => setPosts(prev => [newPost, ...prev])}
                        />
                    </motion.div>
                ))}
            </AnimatePresence>

            {loading && <div className="flex justify-center items-center py-4" aria-live="polite"><Loader2 className="w-6 h-6 animate-spin text-brand" /></div>}
            {!hasMore && posts.length > 0 && <p className="text-center text-gray-400 text-sm pb-4" aria-live="polite">Vous avez vu toutes les publications.</p>}
            {!loading && posts.length === 0 && <p className="text-center text-gray-400 text-sm py-10" aria-live="polite">Aucune publication à afficher pour le moment.</p>}

            <AnimatePresence>
                {postToDelete && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="delete-dialog-title" onClick={() => !isDeleting && setPostToDelete(null)}>
                        <motion.div initial={{ opacity: 0, scale: 0.95, y: ANIMATION_OFFSET_Y }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: ANIMATION_OFFSET_Y }} transition={{ type: "spring", stiffness: SPRING_STIFFNESS, damping: SPRING_DAMPING }} className="bg-white rounded-3xl p-8 w-full max-w-sm shadow-2xl relative border border-gray-100" onClick={(e) => e.stopPropagation()}>
                            <div className="flex flex-col items-center text-center">
                                <div className="w-16 h-16 mb-5 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center border border-emerald-100" aria-hidden="true">
                                    <AlertTriangle size={32} strokeWidth={1.5} />
                                </div>
                                <h3 id="delete-dialog-title" className="text-2xl font-bold text-gray-900 mb-2 tracking-tight">Supprimer la publication ?</h3>
                                <p className="text-sm text-gray-500 leading-relaxed mb-8 px-2 font-medium">Cette action est définitive. Votre publication disparaîtra de votre profil et du fil d'actualité.</p>
                                <div className="flex flex-col gap-3 w-full">
                                    <Button
                                        variant="amber"
                                        size="lg"
                                        onClick={confirmDelete}
                                        disabled={isDeleting}
                                        className="w-full h-14 rounded-2xl font-bold active:scale-95 transition-all"
                                    >
                                        {isDeleting ? <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" /> : "Oui, supprimer"}
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="lg"
                                        onClick={() => setPostToDelete(null)}
                                        disabled={isDeleting}
                                        className="w-full h-14 rounded-2xl font-semibold border-emerald-100 text-emerald-700 hover:bg-emerald-50 active:scale-95 transition-all"
                                    >
                                        Annuler
                                    </Button>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </section>
    );
}