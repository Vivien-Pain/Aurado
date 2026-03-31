import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Send, Loader2 } from 'lucide-react';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import PostItem from './PostItem';
import { createPost, type Post } from '../../../lib/api';

interface PostReplyListProps {
    postId: number;
    replies: Post[];
    currentUserId: string | null;
    onDeleteRequest: (id: number) => void;
    onReplyAdded: (newReply: Post) => void;
    canReply: boolean;
}

export const PostReplyList = ({ postId, replies, currentUserId, onDeleteRequest, onReplyAdded, canReply }: PostReplyListProps) => {
    const [replyContent, setReplyContent] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!replyContent.trim()) return;
        setIsSubmitting(true);
        try {
            const newReply = await createPost(replyContent, postId);
            onReplyAdded(newReply);
            setReplyContent('');
        } catch {
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <motion.section
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-brand/5 bg-gray-50/30"
        >
            <div className="p-6 pt-4 space-y-4">
                <AnimatePresence initial={false}>
                    {replies.map((reply) => (
                        <PostItem
                            key={reply.id}
                            post={reply}
                            isLastElement={false}
                            lastPostElementRef={() => {}}
                            currentUserId={currentUserId}
                            onDeleteRequest={onDeleteRequest}
                            onLike={() => {}}
                            isReply={true}
                        />
                    ))}
                </AnimatePresence>
                {/* On cache complètement le formulaire si on n'a pas le droit de répondre */}
                {canReply && (
                    <form onSubmit={handleSubmit} className="pt-2 flex items-center gap-2">
                        <Input placeholder="Répondre..." value={replyContent} onChange={(e) => setReplyContent(e.target.value)} className="rounded-full" />
                        <Button type="submit" size="icon" disabled={!replyContent.trim() || isSubmitting} className="rounded-full bg-brand text-white hover:bg-brand/90">
                            {isSubmitting ? <Loader2 size={16} className="animate-spin" /> : <Send size={14} />}
                        </Button>
                    </form>
                )}
            </div>
        </motion.section>
    );
};