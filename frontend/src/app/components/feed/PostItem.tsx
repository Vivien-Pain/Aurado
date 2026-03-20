import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader } from '../ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Trash2, MoreHorizontal, Heart, MessageCircle, CornerDownRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { createPost } from '../../../lib/api';

const ANIMATION_OFFSET_Y = 20;

export interface Author {
    id: number;
    displayName?: string;
    email?: string;
    avatar?: string;
}

export interface Post {
    id: number;
    content: string;
    createdAt: string;
    likeCount: number;
    isLiked: boolean;
    author: Author;
    replies?: Post[];
}

interface PostItemProps {
    post: Post;
    isLastElement?: boolean;
    lastPostElementRef?: (node: HTMLDivElement | null) => void;
    animDelay?: number;
    currentUserId: string | null;
    onDeleteRequest: (postId: number) => void;
    onLike: (postId: number) => void;
    onPostUpdated?: () => void;
    isReply?: boolean;
}

const getAuthorName = (author?: Author): string => {
    if (!author) return 'Utilisateur';
    if (author.displayName) return author.displayName;
    if (author.email) return author.email.split('@')[0];
    return 'Utilisateur';
};

const getInitials = (name: string): string => {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
        return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase() || '?';
};

const PostItem = React.memo(({
                                 post,
                                 isLastElement = false,
                                 lastPostElementRef,
                                 animDelay = 0,
                                 currentUserId,
                                 onDeleteRequest,
                                 onLike,
                                 onPostUpdated,
                                 isReply = false
                             }: PostItemProps) => {
    const navigate = useNavigate();
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [showReplyForm, setShowReplyForm] = useState(false);
    const [replyContent, setReplyContent] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const authorName = getAuthorName(post.author);
    const initials = getInitials(authorName);

    const avatarUrl = post.author?.avatar;
    const isOwnPost = currentUserId === String(post.author?.id);

    useEffect(() => {
        const handleClickOutside = () => setIsMenuOpen(false);
        if (isMenuOpen) {
            document.addEventListener('click', handleClickOutside);
        }
        return () => document.removeEventListener('click', handleClickOutside);
    }, [isMenuOpen]);

    const goToProfile = useCallback((authorId: number | undefined, e: React.MouseEvent) => {
        e.stopPropagation();
        if (authorId) navigate(`/profil/${authorId}`);
    }, [navigate]);

    const handleLikeClick = useCallback((e: React.MouseEvent) => {
        e.stopPropagation();
        onLike(post.id);
    }, [onLike, post.id]);

    const handleDeleteClick = useCallback((e: React.MouseEvent) => {
        e.stopPropagation();
        setIsMenuOpen(false);
        onDeleteRequest(post.id);
    }, [onDeleteRequest, post.id]);

    const handleReplySubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!replyContent.trim()) return;

        try {
            setIsSubmitting(true);
            await createPost(replyContent, post.id);
            setReplyContent('');
            setShowReplyForm(false);
            if (onPostUpdated) onPostUpdated();
        } catch (error) {
            console.error('Erreur lors de la réponse:', error);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <motion.div
            ref={isLastElement ? lastPostElementRef : undefined}
            initial={{ opacity: 0, y: ANIMATION_OFFSET_Y }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-50px" }}
            transition={{ duration: 0.4, delay: animDelay }}
        >
            <Card className={`border-none ${isReply ? 'shadow-none bg-gray-50/50 rounded-2xl mb-2' : 'shadow-[0_10px_30px_rgba(0,0,0,0.03)] rounded-[35px] bg-white'} overflow-hidden hover:bg-gray-50/50 transition-colors`}>
                <CardHeader className="flex flex-row items-start justify-between gap-4 pt-6 px-6 pb-2">
                    <div className="flex items-center gap-4">
                        <Avatar
                            className="h-12 w-12 border border-gray-50 cursor-pointer hover:opacity-80 z-10"
                            onClick={(e) => goToProfile(post.author?.id, e)}
                        >
                            {avatarUrl ? (
                                <AvatarImage src={avatarUrl} alt={authorName} />
                            ) : (
                                <AvatarFallback className="bg-brand-light text-brand font-bold">
                                    {initials}
                                </AvatarFallback>
                            )}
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
                        {/* On affiche Like et Réponse UNIQUEMENT si ce n'est PAS une réponse */}
                        {!isReply && (
                            <>
                                <motion.button
                                    whileTap={{ scale: 0.85 }}
                                    onClick={handleLikeClick}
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

                                <motion.button
                                    whileTap={{ scale: 0.85 }}
                                    onClick={(e) => { e.stopPropagation(); setShowReplyForm(!showReplyForm); }}
                                    className={`flex items-center gap-1.5 transition-colors group px-2 py-1 rounded-full ${
                                        showReplyForm ? 'text-blue-500' : 'text-gray-400 hover:text-blue-500'
                                    }`}
                                >
                                    <div className={`p-1.5 rounded-full transition-colors ${
                                        showReplyForm ? 'bg-blue-50 text-blue-500' : 'bg-transparent group-hover:bg-blue-50 group-hover:text-blue-500'
                                    }`}>
                                        <MessageCircle size={20} className="transition-all duration-300" />
                                    </div>
                                    <span className={`text-sm font-semibold pr-1 ${
                                        showReplyForm ? 'text-blue-500' : 'text-gray-500 group-hover:text-blue-500'
                                    }`}>
                                        {post.replies?.length || ''}
                                    </span>
                                </motion.button>
                            </>
                        )}

                        {/* Le bouton supprimer reste accessible pour supprimer sa propre réponse */}
                        {isOwnPost && (
                            <div className="relative">
                                <button
                                    onClick={(e) => { e.stopPropagation(); setIsMenuOpen(!isMenuOpen); }}
                                    className="p-2 text-gray-400 hover:text-brand hover:bg-brand-light rounded-full transition-all"
                                >
                                    <MoreHorizontal size={20} />
                                </button>
                                <AnimatePresence>
                                    {isMenuOpen && (
                                        <motion.div
                                            initial={{ opacity: 0, scale: 0.95, y: -10 }}
                                            animate={{ opacity: 1, scale: 1, y: 0 }}
                                            exit={{ opacity: 0, scale: 0.95, y: -10 }}
                                            className="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-50 overflow-hidden"
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            <button
                                                onClick={handleDeleteClick}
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

                <AnimatePresence>
                    {showReplyForm && !isReply && (
                        <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="px-6 pb-6"
                        >
                            <form onSubmit={handleReplySubmit} className="flex gap-3 items-start bg-gray-50 p-4 rounded-2xl border border-gray-100">
                                <CornerDownRight className="text-gray-400 mt-1" size={18} />
                                <div className="flex-1 flex flex-col gap-3">
                                    <textarea
                                        value={replyContent}
                                        onChange={(e) => setReplyContent(e.target.value)}
                                        placeholder="Postez votre réponse..."
                                        className="w-full bg-white border border-gray-200 rounded-xl p-3 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent transition-all resize-none min-h-[80px]"
                                        disabled={isSubmitting}
                                        autoFocus
                                    />
                                    <div className="flex justify-end">
                                        <button
                                            type="submit"
                                            disabled={!replyContent.trim() || isSubmitting}
                                            className="bg-brand text-white rounded-xl px-5 py-2 text-sm font-bold disabled:opacity-50"
                                        >
                                            Répondre
                                        </button>
                                    </div>
                                </div>
                            </form>
                        </motion.div>
                    )}
                </AnimatePresence>
            </Card>

            {post.replies && post.replies.length > 0 && !isReply && (
                <div className="mt-4 pl-4 border-l-2 border-brand/10 ml-8 flex flex-col gap-4">
                    {post.replies.map((reply) => (
                        <PostItem
                            key={reply.id}
                            post={reply}
                            animDelay={0}
                            currentUserId={currentUserId}
                            onDeleteRequest={onDeleteRequest}
                            onLike={onLike}
                            onPostUpdated={onPostUpdated}
                            isReply={true}
                        />
                    ))}
                </div>
            )}
        </motion.div>
    );
});

export default PostItem;