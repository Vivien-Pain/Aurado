import { motion, AnimatePresence } from 'motion/react';
import { Heart, MessageCircle, MoreHorizontal, Edit2, Trash2 } from 'lucide-react';
import { Button } from '../ui/button';

interface PostActionsProps {
    isLiked: boolean;
    likeCount: number;
    onLike: (e: React.MouseEvent) => void;
    showReplies: boolean;
    onToggleReplies: (e: React.MouseEvent) => void;
    replyCount: number;
    isOwnPost: boolean;
    isMenuOpen: boolean;
    setIsMenuOpen: (val: boolean) => void;
    onEdit: (e: React.MouseEvent) => void;
    onDelete: (e: React.MouseEvent) => void;
    hideRepliesBtn?: boolean;
}

export const PostActions = ({
                                isLiked, likeCount, onLike, showReplies, onToggleReplies,
                                replyCount, isOwnPost, isMenuOpen, setIsMenuOpen, onEdit, onDelete, hideRepliesBtn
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

            {isOwnPost && (
                <div className="relative">
                    <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); setIsMenuOpen(!isMenuOpen); }} className="rounded-full text-gray-400">
                        <MoreHorizontal size={20} />
                    </Button>
                    <AnimatePresence>
                        {isMenuOpen && (
                            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-50 overflow-hidden">
                                <Button variant="ghost" onClick={onEdit} className="w-full justify-start gap-3 px-4 py-3 rounded-none text-gray-700 font-medium"><Edit2 size={18} />Modifier</Button>
                                <Button variant="ghost" onClick={onDelete} className="w-full justify-start gap-3 px-4 py-3 rounded-none text-red-600 font-medium"><Trash2 size={18} />Supprimer</Button>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            )}
        </nav>
    );
};