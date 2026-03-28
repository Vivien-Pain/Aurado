import React, { useEffect, useState, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Card, CardContent, CardHeader } from '../ui/card';
import { AlertCircle, Lock, Pin } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import { API_URL, toggleLikePost, togglePinPost, editPost, retweetPost, type Post } from '../../../lib/api';
import { EditPostModal } from './EditPostModal';
import { RetweetModal } from './RetweetModal';
import { PostHeader } from './PostHeader';
import { PostMedia } from './PostMedia';
import { PostActions } from './PostActions';
import { PostReplyList } from './PostReplyList';

interface PostItemProps {
    post: Post;
    isLastElement: boolean;
    lastPostElementRef: (node: HTMLDivElement | null) => void;
    animDelay: number;
    currentUserId: string | null;
    onDeleteRequest: (postId: number) => void;
    onLike: (postId: number) => void;
    isReply?: boolean;
    onPinToggle?: (postId: number, isPinned: boolean) => void;
    onRetweetSuccess?: (newPost: Post) => void;
}

const PostItem = React.memo(({ post, isLastElement, lastPostElementRef, currentUserId, onDeleteRequest, isReply = false, onPinToggle, onRetweetSuccess }: PostItemProps) => {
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

    useEffect(() => {
        setLocalContent(post.content);
        setLocalMediaUrls(post.mediaUrls || []);
        setLocalIsLiked(!!post.isLiked);
        setLocalLikeCount(post.likeCount || 0);
        setLocalRetweetCount(post.retweetCount || 0);
        setLocalReplies(post.replies || []);
        setLocalIsPinned(!!post.isPinned);
    }, [post]);

    const displayError = (msg: string) => {
        setActionError(msg);
        setTimeout(() => setActionError(null), 4000);
    };

    const handleLikeClick = async (e: React.MouseEvent) => {
        e.stopPropagation();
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
            displayError(err.message || "Erreur lors du like");
        }
    };

    const handleRetweetClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        setIsMenuOpen(false);
        if (isAuthorReadOnly && !isOwnPost) {
            displayError("Cet utilisateur est en mode lecture seule.");
            return;
        }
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
        } catch (err: any) {
            displayError(err.message || "Erreur lors du retweet");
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
        } catch (err: any) {
            displayError(err.message || "Erreur lors de l'épinglage");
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
        } catch (err: any) {
            displayError("Erreur lors de la modification");
        } finally {
            setIsSubmittingEdit(false);
        }
    };

    const formatContent = (content: string) => {
        if (!content) return null;

        const parts = content.split(/(#[a-zA-Z0-9_À-ÿ]+|@[a-zA-Z0-9_]+)/g);

        return parts.map((part, index) => {
            if (part.startsWith('@')) {
                // Pour une mention, on redirige vers une recherche avec la mention complète (ex: @Maud)
                return (
                    <Link
                        key={index}
                        to={`/?q=${encodeURIComponent(part)}`}
                        className="text-blue-500 hover:underline font-semibold"
                    >
                        {part}
                    </Link>
                );
            }
            if (part.startsWith('#')) {
                // Pour un hashtag, on redirige vers une recherche avec le hashtag complet (ex: #React)
                return (
                    <Link
                        key={index}
                        to={`/?q=${encodeURIComponent(part)}`}
                        className="text-blue-500 hover:underline font-semibold"
                    >
                        {part}
                    </Link>
                );
            }
            return <span key={index}>{part}</span>;
        });
    };

    return (
        <article ref={isLastElement ? lastPostElementRef : undefined}>
            <Card className={`relative border-none shadow-lg rounded-3xl bg-white hover:bg-gray-50/50 transition-colors ${localIsPinned && !isReply ? 'border-t-4 border-t-brand rounded-t-xl' : ''}`}>

                {localIsPinned && !isReply && (
                    <div className="px-6 pt-4 pb-0 flex items-center gap-2 text-xs font-bold text-gray-500 uppercase tracking-wider">
                        <Pin size={14} className="text-brand" /> Post épinglé
                    </div>
                )}

                <CardHeader className={`flex flex-row items-start justify-between gap-4 px-6 pb-2 ${localIsPinned && !isReply ? 'pt-2' : 'pt-6'}`}>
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
                        hideRepliesBtn={isReply || (isAuthorReadOnly && !isOwnPost)}
                        isPinned={localIsPinned}
                        onPin={handlePinClick}
                    />
                </CardHeader>

                <hr className="mx-6 border-brand/10 mt-1 mb-4 border-t" />

                <CardContent className="px-6 pb-6">
                    {localContent && <p className="text-gray-800 leading-relaxed text-sm whitespace-pre-wrap">{formatContent(localContent)}</p>}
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