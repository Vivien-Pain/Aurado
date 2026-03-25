import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader } from '../ui/card';
import { AlertCircle, Lock } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { API_URL, toggleLikePost, editPost, type Post } from '../../../lib/api';
import { EditPostModal } from './EditPostModal';
import { PostHeader } from './PostHeader';
import { PostMedia } from './PostMedia';
import { PostActions } from './PostActions';
import { PostReplyList } from './PostReplyList';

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
    const [localIsLiked, setLocalIsLiked] = useState<boolean>(!!post.isLiked);
    const [localLikeCount, setLocalLikeCount] = useState(post.likeCount || 0);
    const [showReplies, setShowReplies] = useState(false);
    const [localReplies, setLocalReplies] = useState<Post[]>(post.replies || []);
    const [actionError, setActionError] = useState<string | null>(null);

    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editContent, setEditContent] = useState(post.content);
    const [editRemovedMedia, setEditRemovedMedia] = useState<string[]>([]);
    const [editNewFiles, setEditNewFiles] = useState<File[]>([]);
    const [editNewPreviews, setEditNewPreviews] = useState<string[]>([]);
    const [isSubmittingEdit, setIsSubmittingEdit] = useState(false);
    const editFileInputRef = useRef<HTMLInputElement>(null);

    const isOwnPost = currentUserId === String(post.author?.id);
    const isAuthorReadOnly = !!post.author?.isReadOnly;

    useEffect(() => {
        setLocalContent(post.content);
        setLocalMediaUrls(post.mediaUrls || []);
        setLocalIsLiked(!!post.isLiked);
        setLocalLikeCount(post.likeCount || 0);
        setLocalReplies(post.replies || []);
    }, [post]);

    const displayError = (msg: string) => {
        setActionError(msg);
        setTimeout(() => setActionError(null), 4000);
    };

    const handleLikeClick = async (e: React.MouseEvent) => {
        e.stopPropagation();

        // Sécurité frontend immédiate : bloque le bouton si l'auteur est en lecture seule (et que ce n'est pas nous-même)
        if (isAuthorReadOnly && !isOwnPost) {
            displayError("Cet utilisateur est en mode lecture seule.");
            return;
        }

        const prevState = { liked: localIsLiked, count: localLikeCount };
        setLocalIsLiked(!localIsLiked);
        setLocalLikeCount(prev => !localIsLiked ? prev + 1 : Math.max(0, prev - 1));

        try {
            const result = await toggleLikePost(post.id);
            setLocalIsLiked(!!result.isLiked);
            setLocalLikeCount(result.likeCount);
        } catch (err: any) {
            setLocalIsLiked(prevState.liked);
            setLocalLikeCount(prevState.count);
            // On affiche le message provenant du backend ("Cet utilisateur est en mode lecture seule.")
            displayError(err.message || "Erreur lors du like");
        }
    };

    const handleEditSubmit = async () => {
        setIsSubmittingEdit(true);
        try {
            const formData = new FormData();
            formData.append('content', editContent);
            editNewFiles.forEach(file => formData.append('newMedia[]', file));
            editRemovedMedia.forEach(url => formData.append('removedMedia[]', url));

            const updatedPost = await editPost(post.id, formData);
            setLocalContent(updatedPost.content);
            setLocalMediaUrls(updatedPost.mediaUrls || []);
            setIsEditModalOpen(false);
        } catch {
            displayError("Erreur lors de la modification");
        } finally {
            setIsSubmittingEdit(false);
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
                    <PostHeader
                        author={post.author}
                        createdAt={post.createdAt}
                        onProfileClick={(e) => { e.stopPropagation(); navigate(`/profil/${post.author?.id}`); }}
                    />
                    <PostActions
                        isLiked={localIsLiked}
                        likeCount={localLikeCount}
                        onLike={handleLikeClick}
                        showReplies={showReplies}
                        onToggleReplies={(e) => { e.stopPropagation(); setShowReplies(!showReplies); }}
                        replyCount={localReplies.length}
                        isOwnPost={isOwnPost}
                        isMenuOpen={isMenuOpen}
                        setIsMenuOpen={setIsMenuOpen}
                        onEdit={(e) => { e.stopPropagation(); setIsEditModalOpen(true); setIsMenuOpen(false); }}
                        onDelete={(e) => { e.stopPropagation(); onDeleteRequest(post.id); setIsMenuOpen(false); }}
                        hideRepliesBtn={isReply || (isAuthorReadOnly && !isOwnPost)}
                    />
                </CardHeader>

                <hr className="mx-6 border-brand/10 mt-1 mb-4 border-t" />

                <CardContent className="px-6 pb-6">
                    {localContent && <p className="text-gray-600 leading-relaxed text-sm whitespace-pre-wrap">{localContent}</p>}
                    <PostMedia mediaUrls={localMediaUrls} baseUrl={baseUrl} />

                    {isAuthorReadOnly && !isReply && (
                        <div className="mt-4 flex items-center gap-2 text-xs font-medium text-amber-600 bg-amber-50 px-3 py-2 rounded-xl w-fit">
                            <Lock size={14} />
                            Interactions désactivées (Lecture seule)
                        </div>
                    )}
                </CardContent>

                <AnimatePresence>
                    {showReplies && (
                        <PostReplyList
                            postId={post.id}
                            replies={localReplies}
                            currentUserId={currentUserId}
                            onDeleteRequest={onDeleteRequest}
                            onReplyAdded={(newReply) => setLocalReplies(prev => [...prev, newReply])}
                        />
                    )}
                </AnimatePresence>
            </Card>

            <AnimatePresence>
                {isEditModalOpen && (
                    <EditPostModal
                        editContent={editContent} setEditContent={setEditContent}
                        editExistingMedia={localMediaUrls} editNewPreviews={editNewPreviews} editNewFiles={editNewFiles}
                        handleRemoveExistingMedia={(url) => {
                            setLocalMediaUrls(prev => prev.filter(u => u !== url));
                            setEditRemovedMedia(prev => [...prev, url]);
                        }}
                        handleRemoveNewMedia={(index) => {
                            setEditNewFiles(prev => prev.filter((_, i) => i !== index));
                            setEditNewPreviews(prev => prev.filter((_, i) => i !== index));
                        }}
                        handleEditFileChange={(e) => {
                            if (e.target.files) {
                                const files = Array.from(e.target.files);
                                setEditNewFiles(prev => [...prev, ...files]);
                                setEditNewPreviews(prev => [...prev, ...files.map(f => URL.createObjectURL(f))]);
                            }
                        }}
                        handleEditSubmit={handleEditSubmit} isSubmittingEdit={isSubmittingEdit}
                        onClose={() => setIsEditModalOpen(false)} baseUrl={baseUrl} editFileInputRef={editFileInputRef}
                    />
                )}
            </AnimatePresence>

            <AnimatePresence>
                {actionError && (
                    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }} className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50">
                        <div className="bg-red-50 text-red-600 text-sm px-4 py-3 rounded-xl font-medium border border-red-100 flex items-center gap-2 shadow-lg">
                            <AlertCircle size={18} />{actionError}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.article>
    );
});

export default PostItem;