// app/components/feed/PostActions.tsx
import { motion, AnimatePresence } from 'motion/react';
import { Heart, MessageCircle, MoreHorizontal, Edit2, Trash2, Pin, Repeat, Lock, Unlock } from 'lucide-react';
import { Button } from '../ui/button';
import React from "react";

interface PostActionsProps {
    isLiked: boolean;
    likeCount: number;
    onLike: (e: React.MouseEvent) => void;
    showReplies: boolean;
    onToggleReplies: (e: React.MouseEvent) => void;
    replyCount: number;
    retweetCount: number;
    onRetweet: (e: React.MouseEvent) => void;
    isOwnPost: boolean;
    isMenuOpen: boolean;
    setIsMenuOpen: (val: boolean) => void;
    onEdit: (e: React.MouseEvent) => void;
    onDelete: (e: React.MouseEvent) => void;
    hideRepliesBtn?: boolean;
    isPinned?: boolean;
    onPin?: (e: React.MouseEvent) => void;
    isLocked?: boolean;
    onLock?: (e: React.MouseEvent) => void;
    hideRetweetBtn?: boolean;
}

export const PostActions = ({
                                isLiked,
                                likeCount,
                                onLike,
                                showReplies,
                                onToggleReplies,
                                replyCount,
                                retweetCount,
                                onRetweet,
                                isOwnPost,
                                isMenuOpen,
                                setIsMenuOpen,
                                onEdit,
                                onDelete,
                                hideRepliesBtn,
                                isPinned = false,
                                onPin,
                                isLocked = false,
                                onLock,
                                hideRetweetBtn
                            }: PostActionsProps) => {
    return (
        <nav className="flex items-center gap-1">
            <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={onLike}
                className={`flex items-center gap-1.5 transition-colors group px-2 py-1 rounded-full ${isLiked ? 'text-brand' : 'text-gray-400 hover:text-brand'}`}
            >
                <div className={`p-1.5 rounded-full transition-colors ${isLiked ? 'bg-brand-light' : 'group-hover:bg-brand-light'}`}>
                    <Heart size={20} fill={isLiked ? 'currentColor' : 'transparent'} />
                </div>
                <span className="text-sm font-semibold">{likeCount > 0 ? likeCount : ''}</span>
            </motion.button>

            {!hideRepliesBtn && (
                <button onClick={onToggleReplies} className="flex items-center gap-1.5 transition-colors group px-2 py-1 rounded-full text-gray-400 hover:text-brand">
                    <div className={`p-1.5 rounded-full ${showReplies ? 'bg-brand-light text-brand' : 'group-hover:bg-brand-light'}`}>
                        <MessageCircle size={20} />
                    </div>
                    <span className="text-sm font-semibold">{replyCount > 0 ? replyCount : ''}</span>
                </button>
            )}

            {!hideRetweetBtn && (
                <motion.button
                    whileTap={{ scale: 0.9 }}
                    onClick={onRetweet}
                    className="flex items-center gap-1.5 transition-colors group px-2 py-1 rounded-full text-gray-400 hover:text-green-600"
                >
                    <div className="p-1.5 rounded-full transition-colors group-hover:bg-green-50">
                        <Repeat size={20} />
                    </div>
                    <span className="text-sm font-semibold">{retweetCount > 0 ? retweetCount : ''}</span>
                </motion.button>
            )}

            {isOwnPost && (
                <div className="relative">
                    <Button variant="ghost" size="icon" onClick={(e) => {
                        e.stopPropagation();
                        setIsMenuOpen(!isMenuOpen);
                    }} className="rounded-full text-gray-400">
                        <MoreHorizontal size={20} />
                    </Button>
                    <AnimatePresence>
                        {isMenuOpen && (
                            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.95 }}
                                        className="absolute right-8 top-0 w-48 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-[100] overflow-hidden flex flex-col">
                                {onPin && (
                                    <Button variant="ghost" onClick={onPin}
                                            className="w-full justify-start gap-3 px-4 py-3 rounded-none text-gray-700 font-medium">
                                        <Pin size={18} className={isPinned ? "text-brand" : ""} />
                                        {isPinned ? 'Désépingler' : 'Épingler au profil'}
                                    </Button>
                                )}
                                {onLock && (
                                    <Button variant="ghost" onClick={onLock}
                                            className="w-full justify-start gap-3 px-4 py-3 rounded-none text-gray-700 font-medium hover:bg-amber-50 hover:text-amber-700">
                                        {isLocked ? <Unlock size={18} /> : <Lock size={18} />}
                                        {isLocked ? 'Déverrouiller les réponses' : 'Verrouiller les réponses'}
                                    </Button>
                                )}
                                <Button variant="ghost" onClick={onEdit}
                                        className="w-full justify-start gap-3 px-4 py-3 rounded-none text-gray-700 font-medium hover:text-brand hover:bg-brand/10">
                                    <Edit2 size={18} />Modifier
                                </Button>
                                <Button variant="ghost" onClick={onDelete}
                                        className="w-full justify-start gap-3 px-4 py-3 rounded-none text-red-600 font-medium hover:text-red-700 hover:bg-red-50">
                                    <Trash2 size={18} />Supprimer
                                </Button>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            )}
        </nav>
    );
};