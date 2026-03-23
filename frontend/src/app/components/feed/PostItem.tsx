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
    const [localMediaUrl, setLocalMediaUrl] = useState(post.mediaUrl);
    const [localIsLiked, setLocalIsLiked] = useState(post.isLiked);
    const [localLikeCount, setLocalLikeCount] = useState(post.likeCount);
    const [showReplies, setShowReplies] = useState(false);
    const [localReplies, setLocalReplies] = useState<Post[]>(post.replies || []);
    const [replyContent, setReplyContent] = useState('');
    const [isSubmittingReply, setIsSubmittingReply] = useState(false);
    const [replyCount, setReplyCount] = useState((post.replies || []).length);
    const [actionError, setActionError] = useState<string | null>(null);

    // États pour la gestion d'erreurs d'images
    const [avatarError, setAvatarError] = useState(false);
    const [mediaError, setMediaError] = useState(false);
    const [editAvatarError, setEditAvatarError] = useState(false);

    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editContent, setEditContent] = useState(post.content);
    const [editMediaFile, setEditMediaFile] = useState<File | null>(null);
    const [editPreviewUrl, setEditPreviewUrl] = useState<string | null>(null);
    const [removeMedia, setRemoveMedia] = useState(false);
    const [isSubmittingEdit, setIsSubmittingEdit] = useState(false);
    const editFileInputRef = useRef<HTMLInputElement>(null);

    const authorName = getAuthorName(post.author);
    const isOwnPost = currentUserId === String(post.author?.id);
    const initials = getInitials(authorName);

    useEffect(() => {
        setLocalContent(post.content);
        setLocalMediaUrl(post.mediaUrl);
        setLocalIsLiked(post.isLiked);
        setLocalLikeCount(post.likeCount);
        setLocalReplies(post.replies || []);
        setReplyCount((post.replies || []).length);
        setAvatarError(false);
        setMediaError(false);
    }, [post]);

    useEffect(() => {
        const handleClickOutside = () => setIsMenuOpen(false);
        if (isMenuOpen) document.addEventListener('click', handleClickOutside);
        return () => document.removeEventListener('click', handleClickOutside);
    }, [isMenuOpen]);

    useEffect(() => {
        return () => {
            if (editPreviewUrl && editPreviewUrl.startsWith('blob:')) URL.revokeObjectURL(editPreviewUrl);
        };
    }, [editPreviewUrl]);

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
        setLocalIsLiked(!localIsLiked);
        setLocalLikeCount(prev => localIsLiked ? Math.max(0, prev - 1) : prev + 1);

        try {
            const response = await fetch(`${API_URL}/posts/${post.id}/like`, { method: 'POST', headers: getAuthHeaders() });
            if (!response.ok) throw new Error('Erreur réseau');

            const result = await response.json();
            setLocalIsLiked(result.isLiked);
            setLocalLikeCount(result.likeCount);
        } catch (error: unknown) {
            setLocalIsLiked(!localIsLiked);
            setLocalLikeCount(prev => localIsLiked ? prev + 1 : Math.max(0, prev - 1));
            displayError("Impossible de liker");
        }
    };

    const handleDeleteClick = useCallback((e: MouseEvent) => {
        e.stopPropagation();
        setIsMenuOpen(false);
        onDeleteRequest(post.id);
    }, [onDeleteRequest, post.id]);

    const handleOpenEdit = (e: MouseEvent) => {
        e.stopPropagation();
        setIsMenuOpen(false);
        setEditContent(localContent);
        setEditMediaFile(null);
        setEditPreviewUrl(localMediaUrl ? `${baseUrl}${localMediaUrl}` : null);
        setRemoveMedia(false);
        setEditAvatarError(false);
        setIsEditModalOpen(true);
    };

    const handleEditFileChange = (e: ChangeEvent<HTMLInputElement>) => {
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
            if (editMediaFile) formData.append('media', editMediaFile);
            if (removeMedia) formData.append('removeMedia', 'true');

            const token = localStorage.getItem('token');
            const response = await fetch(`${API_URL}/posts/${post.id}/edit`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` },
                body: formData
            });

            if (!response.ok) {
                const err = await response.json();
                throw new Error(err.error || "Erreur de modification");
            }

            const updatedPost = await response.json();
            setLocalContent(updatedPost.content);
            setLocalMediaUrl(updatedPost.mediaUrl);
            setIsEditModalOpen(false);
        } catch (err: unknown) {
            displayError(err instanceof Error ? err.message : "Erreur inconnue");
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
            } else {
                displayError("Erreur d'envoi");
            }
        } catch (error: unknown) {
            displayError("Serveur indisponible");
        } finally {
            setIsSubmittingReply(false);
        }
    };

    const MotionArticle = motion.create("article");
    const MotionSection = motion.create("section");

    return (
        <MotionArticle
            ref={isLastElement ? lastPostElementRef : undefined}
            initial={{ opacity: 0, y: ANIMATION_OFFSET_Y }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-50px" }}
            transition={{ duration: 0.4, delay: animDelay }}
        >
            <Card className="border-none shadow-lg rounded-3xl bg-white overflow-hidden hover:bg-gray-50/50 transition-colors">
                <CardHeader className="flex flex-row items-start justify-between gap-4 pt-6 px-6 pb-2">
                    <header className="flex items-center gap-4">
                        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 200, damping: 15 }}>
                            <Avatar className="h-12 w-12 border border-gray-50 cursor-pointer hover:opacity-80 z-10 relative">
                                {post.author?.avatar && !avatarError ? (
                                    <AvatarImage
                                        src={post.author.avatar}
                                        alt={`Avatar de ${authorName}`}
                                        onError={() => setAvatarError(true)}
                                    />
                                ) : (
                                    <AvatarFallback className="bg-brand text-white font-bold text-sm">{initials}</AvatarFallback>
                                )}
                                {avatarError && (
                                    <div className="absolute -bottom-1 -right-1 bg-white rounded-full p-0.5 shadow-sm">
                                        <AlertCircle size={10} className="text-red-500" />
                                    </div>
                                )}
                            </Avatar>
                        </motion.div>
                        <div className="flex flex-col">
                            <span className="font-bold text-gray-700 text-base cursor-pointer hover:underline z-10 w-fit" onClick={(e) => goToProfile(post.author?.id, e)}>{authorName}</span>
                            <time dateTime={post.createdAt} className="text-gray-400 text-xs">
                                {new Date(post.createdAt).toLocaleString('fr-FR')}
                            </time>
                        </div>
                    </header>

                    <nav className="flex items-center gap-1" aria-label="Actions sur la publication">
                        <motion.button whileTap={{ scale: 0.85 }} onClick={handleLikeClick} className={`flex items-center gap-1.5 transition-colors group px-2 py-1 rounded-full ${localIsLiked ? 'text-brand' : 'text-gray-400 hover:text-brand'}`} aria-pressed={localIsLiked} aria-label={localIsLiked ? "Je n'aime plus" : "J'aime"}>
                            <div className={`p-1.5 rounded-full transition-colors ${localIsLiked ? 'bg-brand-light text-brand' : 'bg-transparent group-hover:bg-brand-light group-hover:text-brand'}`}>
                                <Heart size={20} className="transition-all duration-300" fill={localIsLiked ? 'currentColor' : 'transparent'} aria-hidden="true" />
                            </div>
                            <span className={`text-sm font-semibold pr-1 ${localIsLiked ? 'text-brand' : 'text-gray-500 group-hover:text-brand'}`}>{localLikeCount > 0 ? localLikeCount : ''}</span>
                        </motion.button>

                        {!isReply && (
                            <motion.button whileTap={{ scale: 0.85 }} onClick={(e) => { e.stopPropagation(); setShowReplies(!showReplies); }} className="flex items-center gap-1.5 transition-colors group px-2 py-1 rounded-full text-gray-400 hover:text-brand" aria-expanded={showReplies} aria-controls={`replies-${post.id}`} aria-label="Voir les commentaires">
                                <div className="p-1.5 rounded-full transition-colors bg-transparent group-hover:bg-brand-light group-hover:text-brand"><MessageCircle size={20} className="transition-all duration-300" aria-hidden="true" /></div>
                                <span className="text-sm font-semibold pr-1 text-gray-500 group-hover:text-brand">{replyCount > 0 ? replyCount : ''}</span>
                            </motion.button>
                        )}

                        {isOwnPost && (
                            <div className="relative">
                                <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); setIsMenuOpen(!isMenuOpen); }} className="rounded-full text-gray-400 hover:text-brand hover:bg-brand-light" aria-haspopup="menu" aria-expanded={isMenuOpen} aria-label="Options du post">
                                    <MoreHorizontal size={20} aria-hidden="true" />
                                </Button>
                                <AnimatePresence>
                                    {isMenuOpen && (
                                        <motion.div initial={{ opacity: 0, scale: 0.95, y: -10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: -10 }} transition={{ duration: 0.15 }} onClick={(e) => e.stopPropagation()} className="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-50 overflow-hidden" role="menu" aria-label="Menu des actions">
                                            <Button variant="ghost" onClick={handleOpenEdit} className="w-full justify-start gap-3 px-4 py-3 rounded-none text-gray-700" role="menuitem">
                                                <Edit2 size={18} aria-hidden="true" /><span className="font-medium">Modifier</span>
                                            </Button>
                                            <Button variant="ghost" onClick={handleDeleteClick} className="w-full justify-start gap-3 px-4 py-3 rounded-none text-red-600 hover:bg-red-50 hover:text-red-700" role="menuitem">
                                                <Trash2 size={18} aria-hidden="true" /><span className="font-medium">Supprimer</span>
                                            </Button>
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
                    {localMediaUrl && (
                        <figure className="mt-4 rounded-2xl overflow-hidden bg-gray-50 border border-gray-100 flex justify-center items-center m-0 relative">
                            {mediaError ? (
                                <div className="flex flex-col items-center justify-center py-8 px-4 text-center bg-gray-100 w-full">
                                    <AlertCircle size={32} className="text-red-400 mb-2" />
                                    <p className="text-xs text-gray-500 font-medium">Lien média expiré ou invalide</p>
                                </div>
                            ) : (
                                <>
                                    {localMediaUrl.match(/\.(mp4|webm|ogg)$/i) ? (
                                        <video controls className="w-full max-h-96 object-contain">
                                            <source src={`${baseUrl}${localMediaUrl}`} />
                                        </video>
                                    ) : (
                                        <img
                                            src={`${baseUrl}${localMediaUrl}`}
                                            alt="Média attaché au post"
                                            className="w-full max-h-96 object-contain"
                                            loading="lazy"
                                            onError={() => setMediaError(true)}
                                        />
                                    )}
                                </>
                            )}
                        </figure>
                    )}
                </CardContent>

                <AnimatePresence>
                    {actionError && (
                        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="px-6 pb-4">
                            <div className="bg-red-50 text-red-600 text-sm px-4 py-3 rounded-xl font-medium border border-red-100 flex items-center gap-2" role="alert"><AlertCircle size={18} className="shrink-0" aria-hidden="true" />{actionError}</div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {!isReply && (
                    <AnimatePresence>
                        {showReplies && (
                            <MotionSection id={`replies-${post.id}`} aria-label="Commentaires" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden border-t border-brand/5 bg-gray-50/30">
                                <div className="p-6 pt-4 space-y-4">
                                    {localReplies.map((reply, index) => (
                                        <PostItem key={`reply-${reply.id}-${index}`} post={reply} isLastElement={false} lastPostElementRef={() => {}} animDelay={0} currentUserId={currentUserId} onDeleteRequest={onDeleteRequest} onLike={() => {}} isReply={true} />
                                    ))}
                                    <form onSubmit={handleReplySubmit} className="pt-2">
                                        <fieldset className="relative flex items-center border-none p-0 m-0">
                                            <legend className="sr-only">Écrire une réponse</legend>
                                            <Input type="text" placeholder="Écrivez une réponse..." value={replyContent} onChange={(e) => setReplyContent(e.target.value)} className="w-full rounded-full pl-5 pr-14 py-5" aria-label="Votre réponse" />
                                            <Button type="submit" size="icon" disabled={!replyContent.trim() || isSubmittingReply} className="absolute right-1.5 h-8 w-8 rounded-full shadow-sm" aria-label="Envoyer la réponse">
                                                {isSubmittingReply ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Send size={14} className="mr-0.5" aria-hidden="true" />}
                                            </Button>
                                        </fieldset>
                                    </form>
                                </div>
                            </MotionSection>
                        )}
                    </AnimatePresence>
                )}
            </Card>

            <AnimatePresence>
                {isEditModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-gray-900/40 backdrop-blur-sm p-4" onClick={() => setIsEditModalOpen(false)} role="dialog" aria-modal="true" aria-labelledby="modal-title">
                        <motion.div initial={{ opacity: 0, y: "100%" }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: "100%" }} transition={{ type: "spring", stiffness: 300, damping: 25 }} onClick={(e) => e.stopPropagation()} className="bg-white w-full max-w-lg rounded-3xl p-6 shadow-2xl flex flex-col max-h-[90vh]">
                            <header className="flex justify-between items-center mb-6">
                                <Button variant="ghost" onClick={() => setIsEditModalOpen(false)} className="text-gray-500">Annuler</Button>
                                <h3 id="modal-title" className="font-bold text-lg text-gray-900 tracking-tight m-0">Modifier post</h3>
                                <div className="w-16"></div>
                            </header>

                            <div className="flex gap-4 flex-1 overflow-y-auto pb-4">
                                <Avatar className="shadow-sm relative">
                                    {post.author?.avatar && !editAvatarError ? (
                                        <AvatarImage
                                            src={post.author.avatar}
                                            alt=""
                                            onError={() => setEditAvatarError(true)}
                                        />
                                    ) : (
                                        <AvatarFallback className="bg-brand text-white">{initials}</AvatarFallback>
                                    )}
                                    {editAvatarError && (
                                        <div className="absolute -bottom-0.5 -right-0.5 bg-white rounded-full p-0.5">
                                            <AlertCircle size={10} className="text-red-500" />
                                        </div>
                                    )}
                                </Avatar>

                                <div className="w-full flex flex-col">
                                    <textarea autoFocus className="w-full pt-2 text-lg text-gray-700 placeholder:text-gray-300 border-none focus:ring-0 resize-none bg-transparent outline-none min-h-32" placeholder="Modifiez vos pensées..." value={editContent} onChange={(e) => setEditContent(e.target.value)} aria-label="Contenu du post" />

                                    {editPreviewUrl && (
                                        <figure className="relative mt-2 mb-2 rounded-2xl overflow-hidden bg-gray-50 border border-gray-100 flex justify-center items-center m-0">
                                            <Button variant="secondary" size="icon" type="button" onClick={handleRemoveEditMedia} className="absolute top-2 right-2 rounded-full h-8 w-8 opacity-80 hover:opacity-100 z-10" aria-label="Supprimer le média">
                                                <X size={16} aria-hidden="true" />
                                            </Button>
                                            {editPreviewUrl.match(/\.(mp4|webm|ogg)$/i) || editMediaFile?.type.startsWith('video/') ? <video src={editPreviewUrl} className="max-h-60 w-full object-contain" controls /> : <img src={editPreviewUrl} className="max-h-60 w-full object-contain" alt="Aperçu avant modification" />}
                                        </figure>
                                    )}
                                </div>
                            </div>

                            <div className="flex justify-between items-center px-2 mb-6 border-t border-gray-100 pt-4">
                                <input type="file" accept="image/*,video/*" className="hidden" ref={editFileInputRef} onChange={handleEditFileChange} aria-hidden="true" />
                                <Button variant="ghost" size="icon" type="button" onClick={() => editFileInputRef.current?.click()} className="text-brand hover:text-brand hover:bg-brand-light rounded-full" title="Ajouter un média" aria-label="Ajouter une image ou une vidéo">
                                    <ImageIcon size={22} aria-hidden="true" />
                                </Button>
                                <span className={`text-sm ${editContent.length > 280 ? 'text-red-500 font-bold' : 'text-gray-400'}`} aria-live="polite">{`${editContent.length} / 280`}</span>
                            </div>

                            <Button size="lg" onClick={handleEditSubmit} disabled={isSubmittingEdit || (!editContent.trim() && !editMediaFile && !editPreviewUrl) || editContent.length > 280} type="button" className="w-full h-14 rounded-2xl text-lg font-bold shadow-lg shadow-brand/20">
                                {isSubmittingEdit ? <Loader2 className="w-6 h-6 animate-spin" aria-hidden="true" /> : "Enregistrer"}
                            </Button>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </MotionArticle>
    );
});

export default PostItem;