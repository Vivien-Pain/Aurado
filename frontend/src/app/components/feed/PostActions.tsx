import { motion, AnimatePresence } from 'motion/react';
import { Heart, MessageCircle, MoreHorizontal, Edit2, Trash2, Pin, Repeat } from 'lucide-react';
import { Button } from '../ui/button';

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
}

export const PostActions = ({
                                isLiked, likeCount, onLike, showReplies, onToggleReplies,
                                replyCount, retweetCount, onRetweet, isOwnPost, isMenuOpen, setIsMenuOpen, onEdit, onDelete, hideRepliesBtn,
                                isPinned = false, onPin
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

            {/* Le menu déroulant est maintenant affiché pour tout le monde */}
            <div className="relative">
                <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); setIsMenuOpen(!isMenuOpen); }} className="rounded-full text-gray-400">
                    <MoreHorizontal size={20} />
                </Button>
                <AnimatePresence>
                    {isMenuOpen && (
                        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="absolute right-8 top-0 w-48 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-[100] overflow-hidden flex flex-col">

                            {/* Option pour TOUT LE MONDE : Retweeter */}
                            <Button variant="ghost" onClick={(e) => { e.stopPropagation(); setIsMenuOpen(false); onRetweet(e); }} className="w-full justify-start gap-3 px-4 py-3 rounded-none text-gray-700 font-medium hover:text-[#254d32] hover:bg-green-50">
                                <Repeat size={18} />
                                Retweeter {retweetCount > 0 ? `(${retweetCount})` : ''}
                            </Button>

                            {/* Options exclusives UNIQUEMENT à toi (le propriétaire du post) */}
                            {isOwnPost && (
                                <>
                                    <div className="h-px bg-gray-100 w-full my-1"></div>

                                    {onPin && (
                                        <Button variant="ghost" onClick={onPin} className="w-full justify-start gap-3 px-4 py-3 rounded-none text-gray-700 font-medium">
                                            <Pin size={18} className={isPinned ? "text-brand" : ""} />
                                            {isPinned ? 'Désépingler' : 'Épingler au profil'}
                                        </Button>
                                    )}
                                    <Button variant="ghost" onClick={onEdit} className="w-full justify-start gap-3 px-4 py-3 rounded-none text-gray-700 font-medium hover:text-brand hover:bg-brand/10">
                                        <Edit2 size={18} />Modifier
                                    </Button>
                                    <Button variant="ghost" onClick={onDelete} className="w-full justify-start gap-3 px-4 py-3 rounded-none text-red-600 font-medium hover:text-red-700 hover:bg-red-50">
                                        <Trash2 size={18} />Supprimer
                                    </Button>
                                </>
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </nav>
    );
};