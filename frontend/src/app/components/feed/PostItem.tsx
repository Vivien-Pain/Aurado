import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader } from '../ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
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
    mediaUrl?: string;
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
    if (author.displayName) return author.displayName;
    if (author.display_name) return author.display_name;
    if (author.username) return author.username;
    if (author.email) return author.email.split('@')[0];
    return 'Utilisateur';
};

const PostItem = React.memo(({
                                 post,
                                 isLastElement,
                                 lastPostElementRef,
                                 animDelay,
                                 currentUserId,
                                 onDeleteRequest,
                                 isReply = false,
                             }: PostItemProps) => {
    const navigate = useNavigate();
    const baseUrl = API_URL.replace(/\/api$/, '');

    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [localContent, setLocalContent] = useState(post.content);
    const [localMediaUrl, setLocalMediaUrl] = useState(post.mediaUrl);
    const [localIsLiked, setLocalIsLiked] = useState(post.isLiked);
    const [localLikeCount, setLocalLikeCount] = useState(post.likeCount);
    const [showReplies, setShowReplies] = useState(false);
    const [localReplies, setLocalReplies] = useState<Post[]>(post.replies || []);
    const [replyContent, setReplyContent] = useState('');
    const [isSubmittingReply, setIsSubmittingReply] = useState(false);
    const [replyCount, setReplyCount] = useState((post.replies || []).length);
    const [actionError, setActionError] = useState<string | null>(null);

    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editContent, setEditContent] = useState(post.content);
    const [editMediaFile, setEditMediaFile] = useState<File | null>(null);
    const [editPreviewUrl, setEditPreviewUrl] = useState<string | null>(null);
    const [removeMedia, setRemoveMedia] = useState(false);
    const [isSubmittingEdit, setIsSubmittingEdit] = useState(false);
    const editFileInputRef = useRef<HTMLInputElement>(null);

    const authorName = getAuthorName(post.author);
    const isOwnPost = currentUserId === String(post.author?.id);

    useEffect(() => {
        setLocalContent(post.content);
        setLocalMediaUrl(post.mediaUrl);
        setLocalIsLiked(post.isLiked);
        setLocalLikeCount(post.likeCount);
        setLocalReplies(post.replies || []);
        setReplyCount((post.replies || []).length);
    }, [post]);

    useEffect(() => {
        const handleClickOutside = () => setIsMenuOpen(false);
        if (isMenuOpen) {
            document.addEventListener('click', handleClickOutside);
        }
        return () => document.removeEventListener('click', handleClickOutside);
    }, [isMenuOpen]);

    useEffect(() => {
        return () => {
            if (editPreviewUrl && editPreviewUrl.startsWith('blob:')) {
                URL.revokeObjectURL(editPreviewUrl);
            }
        };
    }, [editPreviewUrl]);

    const displayError = (msg: string) => {
        setActionError(msg);
        setTimeout(() => setActionError(null), 4000);
    };

    const goToProfile = useCallback((authorId: number | undefined, e: React.MouseEvent) => {
        e.stopPropagation();
        if (authorId) navigate(`/profil/${authorId}`);
    }, [navigate]);

    const handleLikeClick = async (e: React.MouseEvent) => {
        e.stopPropagation();
        setLocalIsLiked(!localIsLiked);
        setLocalLikeCount(prev => localIsLiked ? Math.max(0, prev - 1) : prev + 1);

        try {
            const response = await fetch(`${API_URL}/posts/${post.id}/like`, {
                method: 'POST',
                headers: getAuthHeaders()
            });

            if (!response.ok) throw new Error('Erreur réseau');

            const result = await response.json();
            setLocalIsLiked(result.isLiked);
            setLocalLikeCount(result.likeCount);
        } catch (error: any) {
            setLocalIsLiked(!localIsLiked);
            setLocalLikeCount(prev => localIsLiked ? prev + 1 : Math.max(0, prev - 1));
            displayError("Impossible de liker");
        }
    };

    const handleDeleteClick = useCallback((e: React.MouseEvent) => {
        e.stopPropagation();
        setIsMenuOpen(false);
        onDeleteRequest(post.id);
    }, [onDeleteRequest, post.id]);

    const handleOpenEdit = (e: React.MouseEvent) => {
        e.stopPropagation();
        setIsMenuOpen(false);
        setEditContent(localContent);
        setEditMediaFile(null);
        setEditPreviewUrl(localMediaUrl ? `${baseUrl}${localMediaUrl}` : null);
        setRemoveMedia(false);
        setIsEditModalOpen(true);
    };

    const handleEditFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setEditMediaFile(file);
            setEditPreviewUrl(URL.createObjectURL(file));
            setRemoveMedia(false);
        }
        if (editFileInputRef.current) editFileInputRef.current.value = '';
    };

    const handleRemoveEditMedia = () => {
        setEditMediaFile(null);
        setEditPreviewUrl(null);
        setRemoveMedia(true);
    };

    const handleEditSubmit = async () => {
        if (!editContent.trim() && !editMediaFile && removeMedia) return;
        setIsSubmittingEdit(true);

        try {
            const formData = new FormData();
            formData.append('content', editContent);
            if (editMediaFile) {
                formData.append('media', editMediaFile);
            }
            if (removeMedia) {
                formData.append('removeMedia', 'true');
            }

            const token = localStorage.getItem('token');
            const response = await fetch(`${API_URL}/posts/${post.id}/edit`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` },
                body: formData
            });

            if (!response.ok) {
                const err = await response.json();
                throw new Error(err.error || "Erreur lors de la modification");
            }

            const updatedPost = await response.json();
            setLocalContent(updatedPost.content);
            setLocalMediaUrl(updatedPost.mediaUrl);
            setIsEditModalOpen(false);
        } catch (err: any) {
            displayError(err.message);
        } finally {
            setIsSubmittingEdit(false);
        }
    };

    const handleReplySubmit = async (e: React.FormEvent) => {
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
            } else {
                displayError("Erreur lors de l'envoi");
            }
        } catch (error) {
            displayError("Impossible de se connecter au serveur.");
        } finally {
            setIsSubmittingReply(false);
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
            <Card className="border-none shadow-[0_10px_30px_rgba(0,0,0,0.03)] rounded-[35px] bg-white overflow-hidden hover:bg-gray-50/50 transition-colors">
                <CardHeader className="flex flex-row items-start justify-between gap-4 pt-6 px-6 pb-2">
                    <div className="flex items-center gap-4">
                        <Avatar
                            className="h-12 w-12 border border-gray-50 cursor-pointer hover:opacity-80 z-10"
                            onClick={(e) => goToProfile(post.author?.id, e)}
                        >
                            <AvatarImage src={post.author?.avatar || "https://i.pinimg.com/736x/7a/9c/51/7a9c5126a655aa763c4f7e830c03a2f5.jpg"} />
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
                            onClick={handleLikeClick}
                            className={`flex items-center gap-1.5 transition-colors group px-2 py-1 rounded-full ${
                                localIsLiked ? 'text-brand' : 'text-gray-400 hover:text-brand'
                            }`}
                        >
                            <div className={`p-1.5 rounded-full transition-colors ${
                                localIsLiked ? 'bg-brand-light text-brand' : 'bg-transparent group-hover:bg-brand-light group-hover:text-brand'
                            }`}>
                                <Heart
                                    size={20}
                                    className="transition-all duration-300"
                                    fill={localIsLiked ? 'currentColor' : 'transparent'}
                                />
                            </div>
                            <span className={`text-sm font-semibold pr-1 ${
                                localIsLiked ? 'text-brand' : 'text-gray-500 group-hover:text-brand'
                            }`}>
                                {localLikeCount > 0 ? localLikeCount : ''}
                            </span>
                        </motion.button>

                        {!isReply && (
                            <motion.button
                                whileTap={{ scale: 0.85 }}
                                onClick={(e) => { e.stopPropagation(); setShowReplies(!showReplies); }}
                                className="flex items-center gap-1.5 transition-colors group px-2 py-1 rounded-full text-gray-400 hover:text-brand"
                            >
                                <div className="p-1.5 rounded-full transition-colors bg-transparent group-hover:bg-brand-light group-hover:text-brand">
                                    <MessageCircle size={20} className="transition-all duration-300" />
                                </div>
                                <span className="text-sm font-semibold pr-1 text-gray-500 group-hover:text-brand">
                                    {replyCount > 0 ? replyCount : ''}
                                </span>
                            </motion.button>
                        )}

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
                                            transition={{ duration: 0.15 }}
                                            onClick={(e) => e.stopPropagation()}
                                            className="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-50 overflow-hidden"
                                        >
                                            <button
                                                onClick={handleOpenEdit}
                                                className="w-full flex items-center gap-3 px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 transition-colors text-left"
                                            >
                                                <Edit2 size={18} />
                                                <span className="font-medium">Modifier</span>
                                            </button>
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
                    {localContent && (
                        <p className="text-gray-600 leading-relaxed text-[15px] whitespace-pre-wrap">
                            {localContent}
                        </p>
                    )}
                    {localMediaUrl && (
                        <div className="mt-4 rounded-2xl overflow-hidden bg-gray-50 border border-gray-100 flex justify-center items-center">
                            {localMediaUrl.match(/\.(mp4|webm|ogg)$/i) ? (
                                <video controls className="w-full max-h-[500px] object-contain">
                                    <source src={`${baseUrl}${localMediaUrl}`} />
                                </video>
                            ) : (
                                <img src={`${baseUrl}${localMediaUrl}`} alt="Média" className="w-full max-h-[500px] object-contain" />
                            )}
                        </div>
                    )}
                </CardContent>

                <AnimatePresence>
                    {actionError && (
                        <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="px-6 pb-4"
                        >
                            <div className="bg-red-50 text-red-600 text-sm px-4 py-3 rounded-xl font-medium border border-red-100 flex items-center gap-2">
                                <AlertCircle size={18} className="shrink-0" />
                                {actionError}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {!isReply && (
                    <AnimatePresence>
                        {showReplies && (
                            <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                className="overflow-hidden border-t border-brand/5 bg-gray-50/30"
                            >
                                <div className="p-6 pt-4 space-y-4">
                                    {localReplies.map((reply, index) => (
                                        <PostItem
                                            key={`reply-${reply.id}-${index}`}
                                            post={reply}
                                            isLastElement={false}
                                            lastPostElementRef={() => {}}
                                            animDelay={0}
                                            currentUserId={currentUserId}
                                            onDeleteRequest={onDeleteRequest}
                                            onLike={() => {}}
                                            isReply={true}
                                        />
                                    ))}

                                    <form onSubmit={handleReplySubmit} className="pt-2">
                                        <div className="relative">
                                            <input
                                                type="text"
                                                placeholder="Écrivez une réponse..."
                                                value={replyContent}
                                                onChange={(e) => setReplyContent(e.target.value)}
                                                className="w-full bg-white border border-gray-200 rounded-full pl-5 pr-14 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand transition-all shadow-sm"
                                            />
                                            <button
                                                type="submit"
                                                disabled={!replyContent.trim() || isSubmittingReply}
                                                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 bg-brand text-white rounded-full flex items-center justify-center hover:bg-brand-hover disabled:opacity-50 disabled:cursor-not-allowed shadow-sm transition-colors"
                                            >
                                                {isSubmittingReply ? <Loader2 size={16} className="animate-spin" /> : <Send size={14} className="mr-0.5" />}
                                            </button>
                                        </div>
                                    </form>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                )}
            </Card>

            <AnimatePresence>
                {isEditModalOpen && (
                    <div
                        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-gray-900/40 backdrop-blur-sm p-4"
                        onClick={() => setIsEditModalOpen(false)}
                    >
                        <motion.div
                            initial={{ opacity: 0, y: "100%" }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: "100%" }}
                            transition={{ type: "spring", stiffness: 300, damping: 25 }}
                            onClick={(e) => e.stopPropagation()}
                            className="bg-white w-full max-w-lg rounded-[32px] p-6 shadow-2xl flex flex-col max-h-[90vh]"
                        >
                            <div className="flex justify-between items-center mb-6">
                                <button type="button" onClick={() => setIsEditModalOpen(false)} className="text-gray-400 hover:text-gray-700 font-medium">
                                    Annuler
                                </button>
                                <span className="font-bold text-lg text-gray-900 tracking-tight">Modifier post</span>
                                <div className="w-16"></div>
                            </div>

                            <div className="flex gap-4 flex-1 overflow-y-auto pb-4">
                                <Avatar className="h-10 w-10 shrink-0 border border-gray-100 shadow-sm">
                                    <AvatarImage src={post.author?.avatar} />
                                    <AvatarFallback className="bg-brand-light text-brand font-bold">
                                        {authorName.charAt(0).toUpperCase()}
                                    </AvatarFallback>
                                </Avatar>

                                <div className="w-full flex flex-col">
                                    <textarea
                                        autoFocus
                                        className="w-full pt-2 text-lg text-gray-700 placeholder:text-gray-300 border-none focus:ring-0 resize-none bg-transparent outline-none min-h-[100px]"
                                        placeholder="Modifiez vos pensées..."
                                        value={editContent}
                                        onChange={(e) => setEditContent(e.target.value)}
                                    />

                                    {editPreviewUrl && (
                                        <div className="relative mt-2 mb-2 rounded-2xl overflow-hidden bg-gray-50 border border-gray-100 flex justify-center items-center">
                                            <button type="button" onClick={handleRemoveEditMedia} className="absolute top-2 right-2 p-1.5 bg-black/60 text-white rounded-full hover:bg-black/80 transition-colors z-10">
                                                <X size={16} />
                                            </button>
                                            {editPreviewUrl.match(/\.(mp4|webm|ogg)$/i) || editMediaFile?.type.startsWith('video/') ? (
                                                <video src={editPreviewUrl} className="max-h-60 w-full object-contain" controls />
                                            ) : (
                                                <img src={editPreviewUrl} className="max-h-60 w-full object-contain" alt="Preview" />
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="flex justify-between items-center px-2 mb-6 border-t border-gray-100 pt-4">
                                <input
                                    type="file"
                                    accept="image/*,video/*"
                                    className="hidden"
                                    ref={editFileInputRef}
                                    onChange={handleEditFileChange}
                                />
                                <button
                                    type="button"
                                    onClick={() => editFileInputRef.current?.click()}
                                    className="text-brand hover:bg-brand-light p-2.5 rounded-full transition-colors flex items-center justify-center"
                                >
                                    <ImageIcon size={22} />
                                </button>
                                <span className={`text-sm ${editContent.length > 280 ? 'text-red-500 font-bold' : 'text-gray-400'}`}>
                                    {`${editContent.length} / 280`}
                                </span>
                            </div>

                            <button
                                onClick={handleEditSubmit}
                                disabled={isSubmittingEdit || (!editContent.trim() && !editMediaFile && !editPreviewUrl) || editContent.length > 280}
                                type="button"
                                className="w-full h-14 rounded-2xl flex items-center justify-center bg-brand hover:bg-brand/90 text-white text-lg font-bold shadow-lg shadow-brand/20 transition-all active:scale-95 disabled:opacity-50 disabled:active:scale-100"
                            >
                                {isSubmittingEdit ? <Loader2 className="w-6 h-6 animate-spin" /> : "Enregistrer"}
                            </button>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </motion.div>
    );
});

export default PostItem;