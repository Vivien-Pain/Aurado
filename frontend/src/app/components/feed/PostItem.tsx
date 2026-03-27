import React, { useEffect, useState, useRef, useCallback, type ChangeEvent, type FormEvent, type MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader } from '../ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Trash2, MoreHorizontal, Heart, MessageCircle, Send, Loader2, AlertCircle, Edit2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { API_URL, toggleLikePost, createPost, editPost, type Post } from '../../../lib/api';
import { getAuthorName, getInitials } from '../../../lib/formatters';
import { EditPostModal } from './EditPostModal';

const ANIMATION_OFFSET_Y = 20;

interface PostItemProps {
    post: Post;
    isLastElement: boolean;
    lastPostElementRef: (node: HTMLDivElement | null) => void;
    animDelay: number;
    currentUserId: string | null;
    onDeleteRequest: (postId: number) => void;
    onLike: (postId: number) => void;
    isReply?: boolean;
}

const PostItem = React.memo(({ post, isLastElement, lastPostElementRef, animDelay, currentUserId, onDeleteRequest, isReply = false }: PostItemProps) => {
    const navigate = useNavigate();
    const baseUrl = API_URL.replace(/\/api$/, '');

    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [localContent, setLocalContent] = useState(post.content);
    const [localMediaUrls, setLocalMediaUrls] = useState<string[]>(post.mediaUrls || []);
    const [localIsLiked, setLocalIsLiked] = useState(post.isLiked);
    const [localLikeCount, setLocalLikeCount] = useState(post.likeCount || 0);
    const [showReplies, setShowReplies] = useState(false);
    const [localReplies, setLocalReplies] = useState<Post[]>(post.replies || []);
    const [replyContent, setReplyContent] = useState('');
    const [isSubmittingReply, setIsSubmittingReply] = useState(false);
    const [replyCount, setReplyCount] = useState((post.replies || []).length);
    const [actionError, setActionError] = useState<string | null>(null);

    const [avatarError, setAvatarError] = useState(false);
    const [mediaError, setMediaError] = useState(false);

    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editContent, setEditContent] = useState(post.content);
    const [editExistingMedia, setEditExistingMedia] = useState<string[]>([]);
    const [editRemovedMedia, setEditRemovedMedia] = useState<string[]>([]);
    const [editNewFiles, setEditNewFiles] = useState<File[]>([]);
    const [editNewPreviews, setEditNewPreviews] = useState<string[]>([]);
    const [isSubmittingEdit, setIsSubmittingEdit] = useState(false);
    const editFileInputRef = useRef<HTMLInputElement>(null);

    const authorName = getAuthorName(post.author);

    // CORRECTION ICI : On force les deux valeurs à être des nombres pour la comparaison
    const isOwnPost = Boolean(currentUserId && post.author?.id && Number(currentUserId) === Number(post.author.id));

    const initials = getInitials(authorName);

    useEffect(() => {
        setLocalContent(post.content);
        setLocalMediaUrls(post.mediaUrls || []);
        setLocalIsLiked(post.isLiked);
        setLocalLikeCount(post.likeCount || 0);
        setLocalReplies(post.replies || []);
        setReplyCount((post.replies || []).length);
    }, [post]);

    useEffect(() => {
        const handleClickOutside = () => setIsMenuOpen(false);
        if (isMenuOpen) document.addEventListener('click', handleClickOutside);
        return () => document.removeEventListener('click', handleClickOutside);
    }, [isMenuOpen]);

    useEffect(() => {
        return () => {
            editNewPreviews.forEach(url => URL.revokeObjectURL(url));
        };
    }, [editNewPreviews]);

    const displayError = (msg: string) => {
        setActionError(msg);
        setTimeout(() => setActionError(null), 4000);
    };

    const goToProfile = useCallback((authorId: number | undefined, e: MouseEvent) => {
        e.stopPropagation();
        if (authorId) navigate(`/profil/${authorId}`);
    }, [navigate]);

    const handleLikeClick = async (e: MouseEvent) => {
        e.stopPropagation();
        const newLikedState = !localIsLiked;
        setLocalIsLiked(newLikedState);
        setLocalLikeCount(prev => newLikedState ? prev + 1 : Math.max(0, prev - 1));

        try {
            const result = await toggleLikePost(post.id);
            setLocalIsLiked(result.isLiked);
            setLocalLikeCount(result.likeCount);
        } catch {
            setLocalIsLiked(!newLikedState);
            setLocalLikeCount(prev => !newLikedState ? prev + 1 : Math.max(0, prev - 1));
            displayError("Erreur lors du like");
        }
    };

    const handleOpenEdit = (e: MouseEvent) => {
        e.stopPropagation();
        setIsMenuOpen(false);
        setEditContent(localContent);
        setEditExistingMedia(localMediaUrls);
        setEditRemovedMedia([]);
        setEditNewFiles([]);
        setEditNewPreviews([]);
        setIsEditModalOpen(true);
    };

    const handleRemoveExistingMedia = (urlToRemove: string) => {
        setEditExistingMedia(prev => prev.filter(url => url !== urlToRemove));
        setEditRemovedMedia(prev => [...prev, urlToRemove]);
    };

    const handleRemoveNewMedia = (indexToRemove: number) => {
        setEditNewFiles(prev => prev.filter((_, i) => i !== indexToRemove));
        setEditNewPreviews(prev => {
            const url = prev[indexToRemove];
            if (url) URL.revokeObjectURL(url);
            return prev.filter((_, i) => i !== indexToRemove);
        });
    };

    const handleEditFileChange = (e: ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            const filesArray = Array.from(e.target.files);
            setEditNewFiles(prev => [...prev, ...filesArray]);

            const newPreviews = filesArray.map(file => URL.createObjectURL(file));
            setEditNewPreviews(prev => [...prev, ...newPreviews]);
        }
        if (editFileInputRef.current) editFileInputRef.current.value = '';
    };

    const handleEditSubmit = async () => {
        if (!editContent.trim() && editExistingMedia.length === 0 && editNewFiles.length === 0) return;
        setIsSubmittingEdit(true);
        try {
            const formData = new FormData();
            formData.append('content', editContent);

            editNewFiles.forEach(file => formData.append('newMedia[]', file));
            editRemovedMedia.forEach(url => formData.append('removedMedia[]', url));

            const updatedPost = await editPost(post.id, formData);
            setLocalContent(updatedPost.content);
            setLocalMediaUrls(updatedPost.mediaUrls || []);
            setMediaError(false);
            setIsEditModalOpen(false);
        } catch {
            displayError("Erreur lors de la modification");
        } finally {
            setIsSubmittingEdit(false);
        }
    };

    const handleReplySubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!replyContent.trim()) return;
        setIsSubmittingReply(true);
        try {
            const newReply = await createPost(replyContent, post.id);
            setLocalReplies(prev => [...prev, newReply]);
            setReplyCount(prev => prev + 1);
            setReplyContent('');
            setShowReplies(true);
        } catch {
            displayError("Erreur d'envoi");
        } finally {
            setIsSubmittingReply(false);
        }
    };

    return (
        <motion.article
            ref={isLastElement ? lastPostElementRef : undefined}
            initial={{ opacity: 0, y: ANIMATION_OFFSET_Y }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: isReply ? 0 : animDelay }}
        >
            <Card className="border-none shadow-lg rounded-3xl bg-white overflow-hidden hover:bg-gray-50/50 transition-colors">
                <CardHeader className="flex flex-row items-start justify-between gap-4 pt-6 px-6 pb-2">
                    <header className="flex items-center gap-4">
                        <Avatar className="h-12 w-12 border border-gray-50 cursor-pointer hover:opacity-80 z-10" onClick={(e) => goToProfile(post.author?.id, e)}>
                            {post.author?.avatar && !avatarError ? (
                                <AvatarImage src={post.author.avatar} alt={authorName} onError={() => setAvatarError(true)} />
                            ) : (
                                <AvatarFallback className="bg-brand text-white font-bold text-sm">{initials}</AvatarFallback>
                            )}
                        </Avatar>
                        <div className="flex flex-col">
                            <span className="font-bold text-gray-700 text-base cursor-pointer hover:underline z-10 w-fit" onClick={(e) => goToProfile(post.author?.id, e)}>{authorName}</span>
                            <time className="text-gray-400 text-xs">{new Date(post.createdAt).toLocaleString('fr-FR')}</time>
                        </div>
                    </header>

                    <nav className="flex items-center gap-1">
                        <motion.button
                            whileTap={{ scale: 0.9 }}
                            onClick={handleLikeClick}
                            className={`flex items-center gap-1.5 transition-colors group px-2 py-1 rounded-full ${localIsLiked ? 'text-brand' : 'text-gray-400 hover:text-brand'}`}
                        >
                            <div className={`p-1.5 rounded-full transition-colors ${localIsLiked ? 'bg-brand-light' : 'group-hover:bg-brand-light'}`}>
                                <Heart size={20} fill={localIsLiked ? 'currentColor' : 'transparent'} />
                            </div>
                            <span className="text-sm font-semibold">{localLikeCount > 0 ? localLikeCount : ''}</span>
                        </motion.button>

                        {!isReply && (
                            <button onClick={(e) => { e.stopPropagation(); setShowReplies(!showReplies); }} className="flex items-center gap-1.5 transition-colors group px-2 py-1 rounded-full text-gray-400 hover:text-brand">
                                <div className="p-1.5 rounded-full group-hover:bg-brand-light"><MessageCircle size={20} /></div>
                                <span className="text-sm font-semibold">{replyCount > 0 ? replyCount : ''}</span>
                            </button>
                        )}

                        {isOwnPost && (
                            <div className="relative">
                                <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); setIsMenuOpen(!isMenuOpen); }} className="rounded-full text-gray-400">
                                    <MoreHorizontal size={20} />
                                </Button>
                                <AnimatePresence>
                                    {isMenuOpen && (
                                        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-50 overflow-hidden">
                                            <Button variant="ghost" onClick={handleOpenEdit} className="w-full justify-start gap-3 px-4 py-3 rounded-none text-gray-700 font-medium"><Edit2 size={18} />Modifier</Button>
                                            <Button variant="ghost" onClick={(e) => { e.stopPropagation(); setIsMenuOpen(false); onDeleteRequest(post.id); }} className="w-full justify-start gap-3 px-4 py-3 rounded-none text-red-600 font-medium"><Trash2 size={18} />Supprimer</Button>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        )}
                    </nav>
                </CardHeader>

                <hr className="mx-6 border-brand/10 mt-1 mb-4 border-t" />

                <CardContent className="px-6 pb-6">
                    {localContent && <p className="text-gray-600 leading-relaxed text-sm whitespace-pre-wrap">{localContent}</p>}

                    {localMediaUrls && localMediaUrls.length > 0 && (
                        <div className={`mt-4 grid gap-2 ${localMediaUrls.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                            {mediaError ? (
                                <div className="flex flex-col items-center py-8 text-gray-400 col-span-full"><AlertCircle size={24} /><p className="text-xs mt-2">Média indisponible</p></div>
                            ) : (
                                localMediaUrls.map((url, index) => (
                                    <div key={index} className="rounded-2xl overflow-hidden bg-gray-50 border border-gray-100 flex justify-center items-center">
                                        {url.match(/\.(mp4|webm|ogg)$/i) ? (
                                            <video controls className="w-full max-h-96 object-cover"><source src={`${baseUrl}${url}`} /></video>
                                        ) : (
                                            <img src={`${baseUrl}${url}`} alt={`Média ${index}`} className="w-full max-h-96 object-cover" onError={() => setMediaError(true)} />
                                        )}
                                    </div>
                                ))
                            )}
                        </div>
                    )}
                </CardContent>

                <AnimatePresence>
                    {showReplies && (
                        <motion.section
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="overflow-hidden border-t border-brand/5 bg-gray-50/30"
                        >
                            <div className="p-6 pt-4 space-y-4">
                                <AnimatePresence initial={false}>
                                    {localReplies.map((reply) => (
                                        <PostItem key={reply.id} post={reply} isLastElement={false} lastPostElementRef={() => {}} animDelay={0} currentUserId={currentUserId} onDeleteRequest={onDeleteRequest} onLike={() => {}} isReply={true} />
                                    ))}
                                </AnimatePresence>
                                <form onSubmit={handleReplySubmit} className="pt-2 flex items-center gap-2">
                                    <Input placeholder="Répondre..." value={replyContent} onChange={(e) => setReplyContent(e.target.value)} className="rounded-full" />
                                    <Button type="submit" size="icon" disabled={!replyContent.trim() || isSubmittingReply} className="rounded-full">
                                        {isSubmittingReply ? <Loader2 size={16} className="animate-spin" /> : <Send size={14} />}
                                    </Button>
                                </form>
                            </div>
                        </motion.section>
                    )}
                </AnimatePresence>
            </Card>

            <AnimatePresence>
                {isEditModalOpen && (
                    <EditPostModal
                        editContent={editContent}
                        setEditContent={setEditContent}
                        editExistingMedia={editExistingMedia}
                        editNewPreviews={editNewPreviews}
                        editNewFiles={editNewFiles}
                        handleRemoveExistingMedia={handleRemoveExistingMedia}
                        handleRemoveNewMedia={handleRemoveNewMedia}
                        handleEditFileChange={handleEditFileChange}
                        handleEditSubmit={handleEditSubmit}
                        isSubmittingEdit={isSubmittingEdit}
                        onClose={() => setIsEditModalOpen(false)}
                        baseUrl={baseUrl}
                        editFileInputRef={editFileInputRef}
                    />
                )}
            </AnimatePresence>

            <AnimatePresence>
                {actionError && (
                    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }} className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50">
                        <div className="bg-red-50 text-red-600 text-sm px-4 py-3 rounded-xl font-medium border border-red-100 flex items-center gap-2 shadow-lg"><AlertCircle size={18} />{actionError}</div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.article>
    );
});

export default PostItem;