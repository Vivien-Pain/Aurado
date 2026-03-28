import React, { useState, useEffect } from 'react';
import { RefreshCw, LogOut, Search, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { API_URL } from '../../../lib/api';
import { getDisplayName, getInitials } from '../../../lib/formatters';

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
    const initials = getInitials(getDisplayName(displayName));
    const baseUrl = API_URL.replace(/\/api$/, '');

    const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState(initialQuery);

    // États pour les filtres basés sur l'image
    const [followsFilter, setFollowsFilter] = useState('any'); // 'any', 'follows'
    const [locationFilter, setLocationFilter] = useState('any'); // 'any', 'near'
    const [dateFilter, setDateFilter] = useState('any'); // 'any', 'today', 'week', 'month'

    useEffect(() => {
        setSearchQuery(initialQuery);
    }, [initialQuery]);

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (onSearch) {
            onSearch({
                q: searchQuery,
                follows: followsFilter,
                location: locationFilter,
                date: dateFilter
            });
        }
        setIsSearchModalOpen(false);
    };

    const OptionButton = ({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) => (
        <button
            type="button"
            onClick={onClick}
            className={`px-4 py-2 rounded-full text-xs font-medium transition-colors border ${active ? 'bg-brand text-white border-brand' : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'}`}
        >
            {label}
        </button>
    );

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

            <AnimatePresence>
                {isSearchModalOpen && (
                    <div
                        className="fixed inset-0 z-[100] flex items-start justify-center pt-20 px-4 bg-black/50 backdrop-blur-sm"
                        onClick={() => setIsSearchModalOpen(false)}
                    >
                        <motion.div
                            initial={{ opacity: 0, y: -30, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -30, scale: 0.95 }}
                            transition={{ duration: 0.2 }}
                            className="bg-white w-full max-w-lg rounded-[24px] shadow-2xl overflow-hidden"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="flex justify-between items-center px-6 py-4 border-b border-gray-100">
                                <h2 className="text-lg font-bold text-gray-900 tracking-tight">Recherche avancée</h2>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => setIsSearchModalOpen(false)}
                                    className="rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 h-8 w-8"
                                >
                                    <X size={18} />
                                </Button>
                            </div>

                            <form onSubmit={handleSearchSubmit} className="p-6 space-y-6">
                                <div className="relative">
                                    <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                                    <Input
                                        type="text"
                                        placeholder="Mots-clés, #hashtags, @utilisateurs..."
                                        className="pl-11 h-12 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 text-sm placeholder:text-gray-400 focus-visible:ring-brand/50 focus-visible:border-brand font-medium w-full"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        autoFocus
                                    />
                                </div>

                                <div className="space-y-3">
                                    <h3 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider pl-1">De qui</h3>
                                    <div className="flex flex-wrap gap-2">
                                        <OptionButton label="N'importe qui" active={followsFilter === 'any'} onClick={() => setFollowsFilter('any')} />
                                        <OptionButton label="Personnes suivies" active={followsFilter === 'follows'} onClick={() => setFollowsFilter('follows')} />
                                    </div>
                                </div>

                                <div className="space-y-3">
                                    <h3 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider pl-1">Où</h3>
                                    <div className="flex flex-wrap gap-2">
                                        <OptionButton label="N'importe où" active={locationFilter === 'any'} onClick={() => setLocationFilter('any')} />
                                        <OptionButton label="Près de vous" active={locationFilter === 'near'} onClick={() => setLocationFilter('near')} />
                                    </div>
                                </div>

                                <div className="space-y-3">
                                    <h3 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider pl-1">Date</h3>
                                    <div className="flex flex-wrap gap-2">
                                        <OptionButton label="Toutes les dates" active={dateFilter === 'any'} onClick={() => setDateFilter('any')} />
                                        <OptionButton label="Aujourd'hui" active={dateFilter === 'today'} onClick={() => setDateFilter('today')} />
                                        <OptionButton label="Cette semaine" active={dateFilter === 'week'} onClick={() => setDateFilter('week')} />
                                        <OptionButton label="Ce mois-ci" active={dateFilter === 'month'} onClick={() => setDateFilter('month')} />
                                    </div>
                                </div>

                                <Button type="submit" className="w-full h-12 rounded-xl bg-brand text-white hover:bg-brand/90 font-bold text-sm shadow-sm transition-transform active:scale-[0.98]">
                                    Rechercher
                                </Button>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </>
    );
}