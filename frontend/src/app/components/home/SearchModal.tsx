import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, X } from 'lucide-react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';

interface SearchModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSearch: (params: { q: string; follows: string; location: string; date: string }) => void;
    initialQuery?: string;
}

const OptionButton = ({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) => (
    <button
        type="button"
        onClick={onClick}
        className={`px-4 py-2 rounded-full text-xs font-medium transition-colors border ${active ? 'bg-brand text-white border-brand' : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'}`}
    >
        {label}
    </button>
);

export function SearchModal({ isOpen, onClose, onSearch, initialQuery = '' }: SearchModalProps) {
    const [searchQuery, setSearchQuery] = useState(initialQuery);
    const [followsFilter, setFollowsFilter] = useState('any');
    const [locationFilter, setLocationFilter] = useState('any');
    const [dateFilter, setDateFilter] = useState('any');

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setSearchQuery(initialQuery);
    }, [initialQuery, isOpen]);

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSearch({
            q: searchQuery,
            follows: followsFilter,
            location: locationFilter,
            date: dateFilter
        });
        onClose();
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div
                    className="fixed inset-0 z-[100] flex items-start justify-center pt-20 px-4 bg-black/50 backdrop-blur-sm"
                    onClick={onClose}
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
                                onClick={onClose}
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
    );
}