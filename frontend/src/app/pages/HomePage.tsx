import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { PostList } from '../components/feed/PostList';
import CreatePostForm from '../components/feed/CreatePostForm';
import { LayoutGrid, User as UserIcon, Plus, LogOut, RefreshCw } from 'lucide-react';
import { API_URL, getAuthHeaders } from '../../lib/api';
import { motion, AnimatePresence } from 'motion/react';

const ANIM_Y_HEADER = -20;
const ANIM_Y_NAV = 100;
const REFRESH_MS = 30000;
const ANIM_SPRING_STIFF = 300;
const ANIM_SPRING_DAMP = 15;

const getDisplayName = (name?: string | null): string => {
    if (name) return name;
    return 'Utilisateur';
};

const getInitials = (name: string): string => {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return name.substring(0, 2).toUpperCase() || '?';
};

interface HomeHeaderProps {
    onRefresh: () => void;
    isRefreshing: boolean;
    onLogout: () => void;
    onGoToProfile: () => void;
    avatar: string | null;
    displayName: string | null;
}

const HomeHeader = ({ onRefresh, isRefreshing, onLogout, onGoToProfile, avatar, displayName }: HomeHeaderProps) => {

    return (
        <motion.header initial={{ opacity: 0, y: ANIM_Y_HEADER }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="px-6 pt-10 pb-4 flex justify-between items-end border-b border-gray-100 mx-4">
            <hgroup>
                <p className="text-gray-400 text-sm">Bienvenue</p>
                <h1 className="text-4xl font-serif font-bold text-gray-800 tracking-tight">Aurado</h1>
            </hgroup>
            <div className="flex items-center gap-2 sm:gap-4">
                <button onClick={onRefresh} className="p-2 text-gray-400 hover:text-brand hover:bg-gray-50 rounded-full transition-all" title="Rafraîchir le fil" aria-label="Rafraîchir">
                    <RefreshCw size={22} className={isRefreshing ? 'animate-spin text-brand' : ''} />
                </button>
                <button onClick={onLogout} className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-all" title="Se déconnecter" aria-label="Se déconnecter">
                    <LogOut size={22} />
                </button>
                <button
                    onClick={onGoToProfile}
                    className="w-10 h-10 rounded-full bg-brand overflow-hidden border border-gray-100 shadow-sm hover:opacity-80 transition-opacity flex items-center justify-center text-white font-bold ml-1 p-0"
                    title="Aller au profil"
                    aria-label={`Profil de ${displayName}`}
                >
                    {avatar ? <img src={avatar} alt={displayName || 'Profil'} className="w-full h-full object-cover" /> : <span className="text-sm font-bold">{getInitials(getDisplayName(displayName))}</span>}
                </button>
            </div>
        </motion.header>
    );
};

interface HomeNavProps {
    isPosting: boolean;
    setIsPosting: (v: boolean) => void;
    onGoToProfile: () => void;
}

const HomeNav = ({ isPosting, setIsPosting, onGoToProfile }: HomeNavProps) => (
    <motion.nav initial={{ opacity: 0, y: ANIM_Y_NAV }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 200, damping: 20, delay: 0.2 }} className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-md border-t border-gray-100 px-10 py-4 flex justify-between items-center rounded-t-[40px] shadow-[0_-5px_20px_rgba(0,0,0,0.05)] z-40">
        <button
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex flex-col items-center gap-1 text-brand hover:opacity-80 transition-opacity bg-transparent border-none p-2 cursor-pointer"
            title="Retour au fil"
            aria-label="Aller au fil"
        >
            <LayoutGrid className="bg-brand-light p-2 rounded-xl w-12 h-12" size={40} />
            <span className="text-[10px] font-medium">Fil</span>
        </button>
        <motion.button animate={{ rotate: isPosting ? 45 : 0 }} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} transition={{ type: 'spring', stiffness: ANIM_SPRING_STIFF, damping: ANIM_SPRING_DAMP }} onClick={() => setIsPosting(true)} className="absolute -top-8 left-1/2 -translate-x-1/2 w-16 h-16 bg-brand-peach text-white rounded-full flex items-center justify-center shadow-lg shadow-brand-peach/40 border-4 border-white active:scale-95 transition-colors" aria-label="Créer un nouveau post">
            <Plus size={32} />
        </motion.button>
        <button
            onClick={onGoToProfile}
            className="flex flex-col items-center gap-1 text-gray-300 hover:text-brand transition-colors bg-transparent border-none p-2 cursor-pointer"
            title="Aller au profil"
            aria-label="Aller à mon profil"
        >
            <UserIcon className="p-2" size={50} />
            <span className="text-[10px] font-medium">Profil</span>
        </button>
    </motion.nav>
);

export function HomePage() {
    const [refreshKey, setRefreshKey] = useState(0);
    const [isPosting, setIsPosting] = useState(false);
    const [currentUserAvatar, setCurrentUserAvatar] = useState<string | null>(null);
    const [currentUserName, setCurrentUserName] = useState<string | null>(null);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [feedType, setFeedType] = useState<'global' | 'following'>('global');
    const [autoRefresh] = useState(() => localStorage.getItem('autoRefresh') === 'true');
    const navigate = useNavigate();
    const currentUserId = localStorage.getItem('userId');

    const fetchUserProfile = useCallback(async () => {
        if (!currentUserId) {
            return;
        }
        try {
            const response = await fetch(`${API_URL}/profiles/${currentUserId}`, { headers: getAuthHeaders() });
            if (!response.ok) {
                throw new Error('Erreur HTTP');
            }
            const data = await response.json();

            // Stocker le displayName
            const displayName = data?.displayName || data?.email?.split('@')[0] || 'Utilisateur';
            setCurrentUserName(displayName);
            localStorage.setItem('userName', displayName);

            // Stocker l'avatar si valide
            if (data?.avatar && data.avatar.trim() !== '') {
                setCurrentUserAvatar(data.avatar);
            } else {
                setCurrentUserAvatar(null);
            }
        } catch (error) {
        }
    }, [currentUserId]);

    useEffect(() => {
        fetchUserProfile().catch(() => {});
    }, [fetchUserProfile]);

    const handleRefresh = () => {
        setIsRefreshing(true);
        setRefreshKey(prev => prev + 1);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setTimeout(() => setIsRefreshing(false), 1000);
    };

    useEffect(() => {
        if (autoRefresh) {
            const interval = setInterval(() => setRefreshKey(prev => prev + 1), REFRESH_MS);
            return () => clearInterval(interval);
        }
    }, [autoRefresh]);

    const handlePostCreated = () => {
        setRefreshKey(prev => prev + 1);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const goToMyProfile = () => currentUserId && navigate(`/profil/${currentUserId}`);
    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('userId');
        navigate('/login');
    };

    return (
        <div className="min-h-screen bg-white pb-24 font-sans">
            <HomeHeader onRefresh={handleRefresh} isRefreshing={isRefreshing} onLogout={handleLogout} onGoToProfile={goToMyProfile} avatar={currentUserAvatar} displayName={currentUserName} />
            <main className="px-4 pt-6 max-w-2xl mx-auto">
                <fieldset className="flex justify-center mb-6 border-none p-0">
                    <legend className="sr-only">Filtrer le fil d'actualité</legend>
                    <div className="bg-gray-100 p-1 rounded-full inline-flex" role="group">
                        <button
                            onClick={() => setFeedType('global')}
                            className={`px-6 py-2 rounded-full text-sm font-semibold transition-all ${feedType === 'global' ? 'bg-white text-brand shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                            aria-pressed={feedType === 'global'}
                        >
                            Pour vous
                        </button>
                        <button
                            onClick={() => setFeedType('following')}
                            className={`px-6 py-2 rounded-full text-sm font-semibold transition-all ${feedType === 'following' ? 'bg-white text-brand shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                            aria-pressed={feedType === 'following'}
                        >
                            Abonnements
                        </button>
                    </div>
                </fieldset>
                <PostList refreshKey={refreshKey} feedType={feedType} />
            </main>
            <AnimatePresence>
                {isPosting && (
                    <CreatePostForm currentUserAvatar={currentUserAvatar} currentUserName={currentUserName || undefined} onPostCreated={handlePostCreated} onClose={() => setIsPosting(false)} />
                )}
            </AnimatePresence>
            <HomeNav isPosting={isPosting} setIsPosting={setIsPosting} onGoToProfile={goToMyProfile} />
        </div>
    );
}