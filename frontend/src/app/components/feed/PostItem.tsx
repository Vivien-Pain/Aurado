import React, { useEffect, useState, useCallback, useRef, type ChangeEvent, type FormEvent, type MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader } from '../ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Trash2, MoreHorizontal, Heart, MessageCircle, Send, Loader2, AlertCircle, Edit2, Image as ImageIcon, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { API_URL, getAuthHeaders } from '../../../lib/api';

const ANIMATION_OFFSET_Y = 20;

export interface Author {
    id: number;
    displayName?: string;
    display_name?: string;
    username?: string;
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
    parentId?: number | null;
    mediaUrls?: string[];
}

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

const getAuthorName = (author?: Author): string => {
    if (!author) return 'Utilisateur';
    return author.displayName || author.display_name || author.username || author.email?.split('@')[0] || 'Utilisateur';
};

const getInitials = (name: string): string => {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return name.substring(0, 2).toUpperCase() || '?';
};

const PostItem = React.memo(({ post, isLastElement, lastPostElementRef, animDelay, currentUserId, onDeleteRequest, isReply = false }: PostItemProps) => {
    const navigate = useNavigate();
    const baseUrl = API_URL.replace(/\/api$/, '');

    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [localContent, setLocalContent] = useState(post.content);
    const [localMediaUrls, setLocalMediaUrls] = useState<string[]>(post.mediaUrls || []);
    const [localIsLiked, setLocalIsLiked] = useState(post.isLiked);
    const [localLikeCount, setLocalLikeCount] = useState(post.likeCount);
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
    const isOwnPost = currentUserId === String(post.author?.id);
    const initials = getInitials(authorName);

    useEffect(() => {
        setLocalContent(post.content);
        setLocalMediaUrls(post.mediaUrls || []);
        setLocalIsLiked(post.isLiked);
        setLocalLikeCount(post.likeCount);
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
            const response = await fetch(`${API_URL}/posts/${post.id}/like`, { method: 'POST', headers: getAuthHeaders() });
            if (!response.ok) throw new Error();
            const result = await response.json();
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

            const response = await fetch(`${API_URL}/posts/${post.id}/edit`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
                body: formData
            });

            if (!response.ok) throw new Error();
            const updatedPost = await response.json();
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
            const response = await fetch(`${API_URL}/posts`, {
                method: 'POST',
                headers: getAuthHeaders(),
                body: JSON.stringify({ content: replyContent, parentId: post.id })
            });
            if (response.ok) {
                const newReply = await response.json();
                setLocalReplies(prev => [...prev, newReply]);
                setReplyCount(prev => prev + 1);
                setReplyContent('');
                setShowReplies(true);
            }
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
                    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-gray-900/40 backdrop-blur-sm p-4" onClick={() => setIsEditModalOpen(false)}>
                        <motion.div initial={{ opacity: 0, y: "100%" }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: "100%" }} transition={{ type: "spring", stiffness: 300, damping: 25 }} onClick={(e) => e.stopPropagation()} className="bg-white w-full max-w-lg rounded-3xl p-6 shadow-2xl flex flex-col max-h-[90vh]">
                            <header className="flex justify-between items-center mb-4">
                                <Button variant="ghost" onClick={() => setIsEditModalOpen(false)}>Annuler</Button>
                                <h3 className="font-bold text-lg">Modifier le post</h3>
                                <div className="w-16"></div>
                            </header>

                            <div className="flex-1 overflow-y-auto">
                                <textarea className="w-full p-4 border rounded-2xl min-h-[120px] outline-none focus:ring-1 focus:ring-brand bg-gray-50" value={editContent} onChange={(e) => setEditContent(e.target.value)} placeholder="Quoi de neuf ?" />

                                {(editExistingMedia.length > 0 || editNewPreviews.length > 0) && (
                                    <div className={`mt-4 grid gap-2 ${editExistingMedia.length + editNewPreviews.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>

                                        {editExistingMedia.map((url, index) => (
                                            <div key={`ext-${index}`} className="relative rounded-2xl overflow-hidden bg-gray-100 flex justify-center items-center border">
                                                <Button variant="gray" size="icon" onClick={() => handleRemoveExistingMedia(url)} className="absolute top-2 right-2 rounded-full h-8 w-8 z-10"><X size={16} /></Button>
                                                {url.match(/\.(mp4|webm|ogg)$/i) ? (
                                                    <video src={`${baseUrl}${url}`} className="max-h-40 w-full object-cover" />
                                                ) : (
                                                    <img src={`${baseUrl}${url}`} alt="Existant" className="max-h-40 w-full object-cover" />
                                                )}
                                            </div>
                                        ))}

                                        {editNewPreviews.map((url, index) => (
                                            <div key={`new-${index}`} className="relative rounded-2xl overflow-hidden bg-gray-100 flex justify-center items-center border">
                                                <Button variant="gray" size="icon" onClick={() => handleRemoveNewMedia(index)} className="absolute top-2 right-2 rounded-full h-8 w-8 z-10"><X size={16} /></Button>
                                                {editNewFiles[index]?.type.startsWith('video/') ? (
                                                    <video src={url} className="max-h-40 w-full object-cover" />
                                                ) : (
                                                    <img src={url} alt="Nouveau" className="max-h-40 w-full object-cover" />
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <footer className="flex justify-between items-center mt-6 pt-4 border-t">
                                <input type="file" multiple accept="image/*,video/*" className="hidden" ref={editFileInputRef} onChange={handleEditFileChange} />
                                <Button variant="ghost" size="icon" onClick={() => editFileInputRef.current?.click()} className="text-brand rounded-full"><ImageIcon size={22} /></Button>
                                <Button onClick={handleEditSubmit} disabled={isSubmittingEdit || (!editContent.trim() && editExistingMedia.length === 0 && editNewFiles.length === 0)} className="px-8 rounded-xl font-bold">
                                    {isSubmittingEdit ? <Loader2 className="animate-spin" /> : "Enregistrer"}
                                </Button>
                            </footer>
                        </motion.div>
                    </div>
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