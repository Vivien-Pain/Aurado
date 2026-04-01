import { motion } from 'motion/react';
import { X, Heart, Repeat, MessageCircle, UserPlus, AtSign, Bell, Trash2 } from 'lucide-react';
import { Button } from '../ui/button';
import { getInitials, getMediaUrl } from '../../../lib/formatters';
import { useNavigate } from 'react-router-dom';
import { type NotificationItem, acceptFollowRequest, rejectFollowRequest } from '../../../lib/api';
import { useState } from 'react';

interface NotificationModalProps {
    notifications: NotificationItem[];
    onClose: () => void;
    isOpen?: boolean;
    onMarkAsRead: (id: number) => void;
    onDelete: (id: number) => void;
}

export function NotificationModal({ notifications, onClose, onMarkAsRead, onDelete }: NotificationModalProps) {
    const navigate = useNavigate();
    const [imgErrors, setImgErrors] = useState<Record<number, boolean>>({});

    const handleImgError = (id: number) => {
        setImgErrors(prev => ({ ...prev, [id]: true }));
    };

    const getIcon = (type: string) => {
        switch (type) {
            case 'like':
                return <Heart size={18} className="text-brand" fill="currentColor" />;
            case 'retweet':
                return <Repeat size={18} className="text-green-500" />;
            case 'reply':
                return <MessageCircle size={18} className="text-brand" fill="currentColor" />;
            case 'follow':
            case 'follow_accepted':
                return <UserPlus size={18} className="text-blue-500" />;
            case 'follow_request':
                return <UserPlus size={18} className="text-amber-500" />;
            case 'follow_rejected':
                return <X size={18} className="text-red-500" />;
            case 'mention':
                return <AtSign size={18} className="text-purple-500" />;
            default:
                return <Bell size={18} className="text-gray-500" />;
        }
    };

    const getActionText = (type: string) => {
        switch (type) {
            case 'like': return 'a aimé votre post.';
            case 'retweet': return 'a retweeté votre post.';
            case 'reply': return 'a répondu à votre post.';
            case 'follow': return 'a commencé à vous suivre.';
            case 'follow_request': return 'a demandé à vous suivre.';
            case 'follow_accepted': return 'a accepté votre demande d\'abonnement.';
            case 'follow_rejected': return 'a refusé votre demande d\'abonnement.';
            case 'mention': return 'vous a mentionné dans un post.';
            default: return 'a interagi avec vous.';
        }
    };

    const handleNotifClick = (notif: NotificationItem) => {
        if (!notif.isRead) {
            onMarkAsRead(notif.id);
        }
        onClose();
        navigate(`/profil/${notif.sender.id}`);
    };

    const handleAccept = async (e: React.MouseEvent, notif: NotificationItem) => {
        e.stopPropagation();
        try {
            await acceptFollowRequest(notif.sender.id);
            onDelete(notif.id);
        } catch (error) {
            console.error(error);
        }
    };

    const handleReject = async (e: React.MouseEvent, notif: NotificationItem) => {
        e.stopPropagation();
        try {
            await rejectFollowRequest(notif.sender.id);
            onDelete(notif.id);
        } catch (error) {
            console.error(error);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex justify-end p-4 sm:p-6 pointer-events-none">
            <div className="absolute inset-0 bg-black/20 pointer-events-auto backdrop-blur-sm" onClick={onClose} />
            <motion.div
                initial={{ x: '100%', opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: '100%', opacity: 0 }}
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
                className="relative bg-white w-full max-w-sm h-full rounded-3xl shadow-2xl flex flex-col overflow-hidden pointer-events-auto"
            >
                <div className="p-5 border-b border-gray-100 flex items-center justify-between bg-white z-10">
                    <h2 className="text-xl font-bold text-gray-900">Notifications</h2>
                    <Button variant="ghost" size="icon" onClick={onClose} className="rounded-full text-gray-500 hover:bg-gray-100">
                        <X size={20} />
                    </Button>
                </div>

                <div className="flex-1 overflow-y-auto p-3 bg-gray-50/50">
                    {notifications.length === 0 ? (
                        <div className="p-8 mt-10 text-center text-gray-500 flex flex-col items-center gap-4">
                            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center">
                                <Bell size={32} className="text-gray-400" />
                            </div>
                            <p className="font-medium">Aucune notification</p>
                        </div>
                    ) : (
                        notifications.map(notif => {
                            const senderAvatarUrl = getMediaUrl(notif.sender.avatar);
                            return (
                                <div
                                    key={notif.id}
                                    onClick={() => handleNotifClick(notif)}
                                    className={`relative p-4 flex gap-3 cursor-pointer rounded-2xl transition-all mb-2 border group pr-12 ${
                                        !notif.isRead
                                            ? 'bg-white border-green-100 shadow-sm ring-1 ring-brand/10'
                                            : 'bg-white border-gray-100 shadow-sm hover:border-gray-200 hover:shadow-md'
                                    }`}
                                >
                                    <div className="pt-1 w-6 flex justify-center shrink-0">
                                        {getIcon(notif.type)}
                                    </div>

                                    <div className="flex-1 min-w-0 flex flex-col gap-2">
                                        <div className="flex items-start gap-3">
                                            <div className="w-10 h-10 shrink-0 rounded-full bg-brand overflow-hidden flex items-center justify-center text-white font-bold border border-gray-200">
                                                {senderAvatarUrl && !imgErrors[notif.sender.id] ? (
                                                    <img
                                                        src={senderAvatarUrl}
                                                        alt={notif.sender.displayName}
                                                        className="w-full h-full object-cover"
                                                        onError={() => handleImgError(notif.sender.id)}
                                                    />
                                                ) : (
                                                    <span className="text-sm font-bold">{getInitials(notif.sender.displayName)}</span>
                                                )}
                                            </div>

                                            <div className="pt-1">
                                                <p className="text-sm text-gray-800 leading-snug">
                                                    <span className="font-bold text-gray-900 mr-1">
                                                        {notif.sender.displayName}
                                                    </span>
                                                    {getActionText(notif.type)}
                                                </p>
                                            </div>
                                        </div>

                                        {notif.post && (
                                            <div className="mt-1 ml-[52px] text-sm text-gray-600 bg-gray-50 p-3 rounded-xl border border-gray-100 line-clamp-2">
                                                {notif.post.content}
                                            </div>
                                        )}

                                        {notif.type === 'follow_request' && (
                                            <div className="flex gap-2 mt-2 ml-[52px]">
                                                <Button size="sm" onClick={(e) => handleAccept(e, notif)} className="rounded-full bg-brand text-white hover:bg-brand/90 px-4">
                                                    Accepter
                                                </Button>
                                                <Button size="sm" variant="outline" onClick={(e) => handleReject(e, notif)} className="rounded-full border-gray-200 text-gray-700 hover:bg-gray-100 px-4">
                                                    Refuser
                                                </Button>
                                            </div>
                                        )}
                                    </div>

                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onDelete(notif.id);
                                        }}
                                        className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity h-8 w-8 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-full"
                                        title="Supprimer la notification"
                                    >
                                        <Trash2 size={16} />
                                    </Button>
                                </div>
                            );
                        })
                    )}
                </div>
            </motion.div>
        </div>
    );
}