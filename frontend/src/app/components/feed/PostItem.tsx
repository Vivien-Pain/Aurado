import React, { useEffect, useState, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Card, CardContent, CardHeader } from '../ui/card';
import { AlertCircle, Lock, Pin } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import { API_URL, toggleLikePost, togglePinPost, toggleLockPost, editPost, retweetPost, type Post } from '../../../lib/api';
import { EditPostModal } from './EditPostModal';
import { RetweetModal } from './RetweetModal';
import { PostHeader } from './PostHeader';
import { PostMedia } from './PostMedia';
import { PostActions } from './PostActions';
import { PostReplyList } from './PostReplyList';
import { FormattedContent } from './FormattedContent';

interface PostItemProps {
    post: Post;
    isLastElement: boolean;
    lastPostElementRef: (node: HTMLDivElement | null) => void;
    currentUserId: string | null;
    currentUserIsReadOnly?: boolean;
    onDeleteRequest: (postId: number) => void;
    onLike: (postId: number) => void;
    isReply?: boolean;
    isProfileFeed?: boolean;
    onPinToggle?: (postId: number, isPinned: boolean) => void;
    onRetweetSuccess?: (newPost: Post) => void;
}

const PostItem = React.memo(({ post, isLastElement, lastPostElementRef, currentUserId, currentUserIsReadOnly = false, onDeleteRequest, isReply = false, isProfileFeed = false, onPinToggle, onRetweetSuccess }: PostItemProps) => {
    const navigate = useNavigate();
    const baseUrl = API_URL.replace(/\/api$/, '');

    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [localContent, setLocalContent] = useState(post.content);
    const [localMediaUrls, setLocalMediaUrls] = useState<string[]>(post.mediaUrls || []);
    const [localIsLiked, setLocalIsLiked] = useState<boolean>(!!post.isLiked);
    const [localLikeCount, setLocalLikeCount] = useState(post.likeCount || 0);
    const [localRetweetCount, setLocalRetweetCount] = useState(post.retweetCount || 0);
    const [showReplies, setShowReplies] = useState(false);
    const [localReplies, setLocalReplies] = useState<Post[]>(post.replies || []);
    const [localIsPinned, setLocalIsPinned] = useState<boolean>(!!post.isPinned);
    const [localIsLocked, setLocalIsLocked] = useState<boolean>(!!post.isLocked);
    const [actionError, setActionError] = useState<string | null>(null);

    const [isRetweetModalOpen, setIsRetweetModalOpen] = useState(false);
    const [retweetComment, setRetweetComment] = useState('');
    const [isSubmittingRetweet, setIsSubmittingRetweet] = useState(false);

    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editContent, setEditContent] = useState('');
    const [nonEditableContent, setNonEditableContent] = useState('');
    const [editRemovedMedia, setEditRemovedMedia] = useState<string[]>([]);
    const [editNewFiles, setEditNewFiles] = useState<File[]>([]);
    const [editNewPreviews, setEditNewPreviews] = useState<string[]>([]);
    const [isSubmittingEdit, setIsSubmittingEdit] = useState(false);
    const editFileInputRef = useRef<HTMLInputElement>(null);

    const isOwnPost = currentUserId !== null && post.author?.id !== undefined && String(currentUserId) === String(post.author?.id);
    const isAuthorReadOnly = !!post.author?.isReadOnly;
    const isFollower = !!post.author?.isFollowing;
    const isAuthorPrivate = !!post.author?.isPrivate;

    const extractedHashtags = localContent
        ? Array.from(new Set(localContent.match(/#[a-zA-Z0-9_À-ÿ]+/g) || []))
        : [];

    const displayAsPinned = localIsPinned && !isReply && isProfileFeed;

    // CORRECTION ICI : !currentUserIsReadOnly est maintenant obligatoire dans tous les cas
    const canReply = !currentUserIsReadOnly && !isAuthorReadOnly && !localIsLocked && (!post.author?.followersOnlyReplies || isOwnPost || isFollower);
    const hideRepliesBtn = isReply || !canReply;
    const hideRetweetBtn = isAuthorPrivate || isAuthorReadOnly || currentUserIsReadOnly;

    useEffect(() => {
        setLocalContent(post.content);
        setLocalMediaUrls(post.mediaUrls || []);
        setLocalIsLiked(!!post.isLiked);
        setLocalLikeCount(post.likeCount || 0);
        setLocalRetweetCount(post.retweetCount || 0);
        setLocalReplies(post.replies || []);
        setLocalIsPinned(!!post.isPinned);
        setLocalIsLocked(!!post.isLocked);
    }, [post]);

    const displayError = (msg: string) => {
        setActionError(msg);
        setTimeout(() => setActionError(null), 4000);
    };

    const handleLikeClick = async (e: React.MouseEvent) => {
        e.stopPropagation();

        const prevState = { liked: localIsLiked, count: localLikeCount };
        setLocalIsLiked(!localIsLiked);
        setLocalLikeCount(prev => !localIsLiked ? prev + 1 : Math.max(0, prev - 1));

        try {
            const result = await toggleLikePost(post.id);
            setLocalIsLiked(!!result.isLiked);
            setLocalLikeCount(result.likeCount);
        } catch (err: unknown) {
            setLocalIsLiked(prevState.liked);
            setLocalLikeCount(prevState.count);
            displayError(err instanceof Error ? err.message : "Erreur lors du like");
        }
    };

    const handleRetweetClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        setIsMenuOpen(false);
        setIsRetweetModalOpen(true);
    };

    const submitRetweet = async () => {
        setIsSubmittingRetweet(true);
        try {
            const newRetweet = await retweetPost(post.id, retweetComment);
            setLocalRetweetCount(prev => prev + 1);
            setIsRetweetModalOpen(false);
            setRetweetComment('');

            if (onRetweetSuccess) {
                onRetweetSuccess(newRetweet);
            }
        } catch (err: unknown) {
            displayError(err instanceof Error ? err.message : "Erreur lors du retweet");
        } finally {
            setIsSubmittingRetweet(false);
        }
    };

    const handlePinClick = async (e: React.MouseEvent) => {
        e.stopPropagation();
        setIsMenuOpen(false);
        try {
            const result = await togglePinPost(post.id);
            setLocalIsPinned(result.isPinned);
            if (onPinToggle) {
                onPinToggle(post.id, result.isPinned);
            }
        } catch (err: unknown) {
            displayError(err instanceof Error ? err.message : "Erreur lors de l'épinglage");
        }
    };

    const handleLockClick = async (e: React.MouseEvent) => {
        e.stopPropagation();
        setIsMenuOpen(false);
        try {
            const result = await toggleLockPost(post.id);
            setLocalIsLocked(result.isLocked);
            if (result.isLocked) {
                setShowReplies(false);
            }
        } catch (err: unknown) {
            displayError(err instanceof Error ? err.message : "Erreur lors du verrouillage");
        }
    };

    const handleOpenEdit = (e: React.MouseEvent) => {
        e.stopPropagation();
        setIsMenuOpen(false);

        const rtMarker = "🔄 RT @";
        const markerIndex = localContent.indexOf(rtMarker);

        if (markerIndex !== -1) {
            const userComment = localContent.substring(0, markerIndex).trim();
            const lockedOriginal = localContent.substring(markerIndex).trim();
            setEditContent(userComment);
            setNonEditableContent(lockedOriginal);
        } else {
            setEditContent(localContent);
            setNonEditableContent('');
        }

        setEditRemovedMedia([]);
        setEditNewFiles([]);
        setEditNewPreviews([]);
        setIsEditModalOpen(true);
    };

    const handleEditSubmit = async () => {
        setIsSubmittingEdit(true);
        try {
            const formData = new FormData();
            let finalContent = editContent.trim();

            if (nonEditableContent) {
                finalContent = finalContent ? `${finalContent}\n\n${nonEditableContent}` : nonEditableContent;
            }

            formData.append('content', finalContent);
            editNewFiles.forEach(file => formData.append('newMedia[]', file));
            editRemovedMedia.forEach(url => formData.append('removedMedia[]', url));

            const updatedPost = await editPost(post.id, formData);
            setLocalContent(updatedPost.content);
            setLocalMediaUrls(updatedPost.mediaUrls || []);
            setIsEditModalOpen(false);
        } catch (err: unknown) {
            displayError("Erreur lors de la modification");
        } finally {
            setIsSubmittingEdit(false);
        }
    };

    return (
        <article ref={isLastElement ? lastPostElementRef : undefined}>
            <Card className={`relative border-none shadow-lg rounded-3xl bg-white hover:bg-gray-50/50 transition-colors ${displayAsPinned ? 'border-t-4 border-t-brand rounded-t-xl' : ''}`}>

                {displayAsPinned && (
                    <div className="px-6 pt-4 pb-0 flex items-center gap-2 text-xs font-bold text-gray-500 uppercase tracking-wider">
                        <Pin size={14} className="text-brand" /> Post épinglé
                    </div>
                )}

                <CardHeader className={`flex flex-row items-start justify-between gap-4 px-6 pb-2 ${displayAsPinned ? 'pt-2' : 'pt-6'}`}>
                    <PostHeader
                        author={post.author}
                        createdAt={post.createdAt}
                        onProfileClick={(e) => { e.stopPropagation(); navigate(`/profil/${post.author?.id}`); }}
                    />
                    <PostActions
                        isLiked={localIsLiked}
                        likeCount={localLikeCount}
                        onLike={handleLikeClick}
                        retweetCount={localRetweetCount}
                        onRetweet={handleRetweetClick}
                        showReplies={showReplies}
                        onToggleReplies={(e) => { e.stopPropagation(); setShowReplies(!showReplies); }}
                        replyCount={localReplies.length}
                        isOwnPost={isOwnPost}
                        isMenuOpen={isMenuOpen}
                        setIsMenuOpen={setIsMenuOpen}
                        onEdit={handleOpenEdit}
                        onDelete={(e) => { e.stopPropagation(); onDeleteRequest(post.id); setIsMenuOpen(false); }}
                        hideRepliesBtn={hideRepliesBtn}
                        hideRetweetBtn={hideRetweetBtn}
                        isPinned={localIsPinned}
                        onPin={handlePinClick}
                        isLocked={localIsLocked}
                        onLock={handleLockClick}
                    />
                </CardHeader>

                <hr className="mx-6 border-brand/10 mt-1 mb-4 border-t" />

                <CardContent className="px-6 pb-6">
                    <FormattedContent content={localContent} />
                    <PostMedia mediaUrls={localMediaUrls} />

                    {extractedHashtags.length > 0 && (
                        <div className="mt-4 flex flex-wrap gap-2">
                            {extractedHashtags.map((tag, index) => (
                                <Link
                                    key={index}
                                    to={`/?q=${encodeURIComponent(tag)}`}
                                    className="bg-brand/10 text-brand px-3 py-1.5 rounded-xl text-xs font-bold hover:bg-brand/20 transition-colors"
                                    onClick={(e) => e.stopPropagation()}
                                >
                                    {tag}
                                </Link>
                            ))}
                        </div>
                    )}

                    {currentUserIsReadOnly && isOwnPost && !isReply && (
                        <div className="mt-4 flex items-center gap-2 text-xs font-medium text-white bg-amber-500 px-3 py-2 rounded-xl w-fit shadow-sm">
                            <Lock size={14} />
                            Votre compte est en mode lecture seule
                        </div>
                    )}

                    {isAuthorReadOnly && !isReply && !isOwnPost && (
                        <div className="mt-4 flex items-center gap-2 text-xs font-medium text-white bg-brand px-3 py-2 rounded-xl w-fit shadow-sm">
                            <Lock size={14} />
                            Interactions désactivées (Lecture seule)
                        </div>
                    )}

                    {localIsLocked && !isAuthorReadOnly && !isReply && (
                        <div className="mt-4 flex items-center gap-2 text-xs font-medium text-white bg-brand px-3 py-2 rounded-xl w-fit shadow-sm">
                            <Lock size={14} />
                            Les réponses à ce post sont verrouillées
                        </div>
                    )}

                    {!localIsLocked && !isAuthorReadOnly && post.author?.followersOnlyReplies && !isOwnPost && !isReply && (
                        <div className="mt-4 flex items-center gap-2 text-xs font-medium text-white bg-brand px-3 py-2 rounded-xl w-fit shadow-sm">
                            <Lock size={14} />
                            {isFollower
                                ? "Réponses limitées aux abonnés (Vous pouvez répondre)"
                                : "Seuls les abonnés peuvent répondre"
                            }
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
                            canReply={canReply}
                        />
                    )}
                </AnimatePresence>
            </Card>

            <AnimatePresence>
                {isEditModalOpen && (
                    <EditPostModal
                        editContent={editContent}
                        setEditContent={setEditContent}
                        nonEditableContent={nonEditableContent}
                        editExistingMedia={localMediaUrls}
                        editNewPreviews={editNewPreviews}
                        editNewFiles={editNewFiles}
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
                        handleEditSubmit={handleEditSubmit}
                        isSubmittingEdit={isSubmittingEdit}
                        onClose={() => setIsEditModalOpen(false)}
                        baseUrl={baseUrl}
                        editFileInputRef={editFileInputRef}
                    />
                )}
            </AnimatePresence>

            <AnimatePresence>
                {isRetweetModalOpen && (
                    <RetweetModal
                        comment={retweetComment}
                        setComment={setRetweetComment}
                        onSubmit={submitRetweet}
                        isSubmitting={isSubmittingRetweet}
                        onClose={() => setIsRetweetModalOpen(false)}
                    />
                )}
            </AnimatePresence>

            <AnimatePresence>
                {actionError && (
                    <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50">
                        <div className="bg-red-50 text-red-600 text-sm px-4 py-3 rounded-xl font-medium border border-red-100 flex items-center gap-2 shadow-lg">
                            <AlertCircle size={18} />{actionError}
                        </div>
                    </div>
                )}
            </AnimatePresence>
        </article>
    );
});

export default PostItem;