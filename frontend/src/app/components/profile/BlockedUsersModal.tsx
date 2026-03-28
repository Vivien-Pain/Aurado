import { useState } from 'react';
import { motion } from 'motion/react';
import { Loader2, ShieldBan, X } from 'lucide-react';
import { Button } from '../ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { type BlockedUser, API_URL } from '../../../lib/api';
import { getInitials } from '../../../lib/formatters';

interface BlockedUsersModalProps {
    blockedUsers: BlockedUser[];
    loading: boolean;
    onClose: () => void;
    onUnblock: (id: number) => void;
}

export function BlockedUsersModal({ blockedUsers, loading, onClose, onUnblock }: BlockedUsersModalProps) {
    const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});
    const baseUrl = API_URL.replace(/\/api$/, '');

    const handleImageError = (id: number) => {
        setFailedImages(prev => ({ ...prev, [id]: true }));
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
            >
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                    <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                        <ShieldBan size={20} /> Comptes bloqués
                    </h3>
                    <Button variant="ghost" size="icon" onClick={onClose} className="rounded-full">
                        <X size={20} />
                    </Button>
                </div>

                <div className="overflow-y-auto p-2">
                    {loading ? (
                        <div className="flex justify-center p-8">
                            <Loader2 className="animate-spin text-brand" />
                        </div>
                    ) : blockedUsers.length === 0 ? (
                        <div className="text-center p-8 text-gray-500">
                            Vous n'avez bloqué personne.
                        </div>
                    ) : (
                        <div className="flex flex-col divide-y divide-gray-50">
                            {blockedUsers.map(u => {
                                const avatarUrl = u.avatar
                                    ? (u.avatar.startsWith('http') ? u.avatar : `${baseUrl}${u.avatar}`)
                                    : null;

                                return (
                                    <div key={u.id} className="flex items-center justify-between p-4 hover:bg-gray-50 transition-colors">
                                        <div className="flex items-center gap-3">
                                            <Avatar>
                                                {avatarUrl && !failedImages[u.id] ? (
                                                    <AvatarImage
                                                        src={avatarUrl}
                                                        onError={() => handleImageError(u.id)}
                                                        alt={u.displayName}
                                                    />
                                                ) : null}
                                                <AvatarFallback className="bg-brand text-white font-medium">
                                                    {getInitials(u.displayName)}
                                                </AvatarFallback>
                                            </Avatar>
                                            <span className="font-semibold text-gray-900">{u.displayName}</span>
                                        </div>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => onUnblock(u.id)}
                                            className="rounded-full"
                                        >
                                            Débloquer
                                        </Button>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </motion.div>
        </div>
    );
}