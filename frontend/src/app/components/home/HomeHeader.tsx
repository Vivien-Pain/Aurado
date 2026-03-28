import { useState } from 'react';
import { RefreshCw, LogOut, Search } from 'lucide-react';
import { motion } from 'motion/react';
import { Button } from '../ui/button';
import { API_URL } from '../../../lib/api';
import { getDisplayName, getInitials } from '../../../lib/formatters';
import { SearchModal } from './SearchModal';

const ANIM_Y_HEADER = -20;

interface HomeHeaderProps {
    onRefresh: () => void;
    isRefreshing: boolean;
    onLogout: () => void;
    onGoToProfile: () => void;
    avatar: string | null;
    displayName: string | null;
    onSearch?: (params: { q: string; follows: string; location: string; date: string }) => void;
    initialQuery?: string;
}

export function HomeHeader({ onRefresh, isRefreshing, onLogout, onGoToProfile, avatar, displayName, onSearch, initialQuery = '' }: HomeHeaderProps) {
    const [imgError, setImgError] = useState(false);
    const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);

    const initials = getInitials(getDisplayName(displayName));
    const baseUrl = API_URL.replace(/\/api$/, '');

    return (
        <>
            <motion.header initial={{ opacity: 0, y: ANIM_Y_HEADER }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="px-6 pt-10 pb-4 flex justify-between items-end border-b border-gray-100 mx-4">
                <hgroup>
                    <p className="text-gray-400 text-sm">Bienvenue</p>
                    <h1 className="text-4xl font-serif font-bold text-gray-800 tracking-tight">Aurado</h1>
                </hgroup>
                <div className="flex items-center gap-2 sm:gap-4">
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setIsSearchModalOpen(true)}
                        className="rounded-full text-gray-400 hover:text-brand"
                        title="Rechercher"
                        aria-label="Rechercher"
                    >
                        <Search size={22} />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={onRefresh} className="rounded-full text-gray-400 hover:text-brand" title="Rafraîchir le fil" aria-label="Rafraîchir">
                        <RefreshCw size={22} className={isRefreshing ? 'animate-spin text-brand' : ''} />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={onLogout} className="rounded-full text-gray-400 hover:text-red-500 hover:bg-red-50" title="Se déconnecter" aria-label="Se déconnecter">
                        <LogOut size={22} />
                    </Button>
                    <button
                        onClick={onGoToProfile}
                        className="w-10 h-10 rounded-full bg-brand overflow-hidden border border-gray-100 shadow-sm hover:opacity-80 transition-opacity flex items-center justify-center text-white font-bold ml-1 p-0 relative"
                        title="Aller au profil"
                        aria-label={`Profil de ${displayName}`}
                    >
                        {avatar && !imgError ? (
                            <img
                                src={avatar.startsWith('http') ? avatar : `${baseUrl}${avatar}`}
                                alt={displayName || 'Profil'}
                                className="w-full h-full object-cover"
                                onError={() => setImgError(true)}
                            />
                        ) : (
                            <span className="text-sm font-bold">{initials}</span>
                        )}
                    </button>
                </div>
            </motion.header>

            {onSearch && (
                <SearchModal
                    isOpen={isSearchModalOpen}
                    onClose={() => setIsSearchModalOpen(false)}
                    onSearch={onSearch}
                    initialQuery={initialQuery}
                />
            )}
        </>
    );
}