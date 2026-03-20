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

const HomeHeader = ({
                        onRefresh,
                        isRefreshing,
                        onLogout,
                        onGoToProfile,
                        avatar
                    }: {
    onRefresh: () => void,
    isRefreshing: boolean,
    onLogout: () => void,
    onGoToProfile: () => void,
    avatar: string | null
}) => (
    <motion.header
        initial={{ opacity: 0, y: ANIM_Y_HEADER }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="px-6 pt-10 pb-4 flex justify-between items-end border-b border-gray-100 mx-4"
    >
        <div>
            <p className="text-gray-400 text-sm">Bienvenue</p>
            <h1 className="text-4xl font-serif font-bold text-gray-800 tracking-tight">Aurado</h1>
        </div>
        <div className="flex items-center gap-2 sm:gap-4">
            <button
                onClick={onRefresh}
                className="p-2 text-gray-400 hover:text-brand hover:bg-gray-50 rounded-full transition-all"
                title="Rafraîchir le fil"
            >
                <RefreshCw size={22} className={isRefreshing ? 'animate-spin text-brand' : ''} />
            </button>
            <button
                onClick={onLogout}
                className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-all"
                title="Se déconnecter"
            >
                <LogOut size={22} />
            </button>
            <div
                onClick={onGoToProfile}
                className={"w-10 h-10 rounded-full bg-brand-light overflow-hidden border border-gray-100 " +
                    "shadow-sm cursor-pointer hover:opacity-80 transition-opacity flex items-center " +
                    "justify-center text-brand font-bold ml-1"}
            >
                <img
                    src={avatar || 'https://i.pinimg.com/736x/7a/9c/51/7a9c5126a655aa763c4f7e830c03a2f5.jpg'}
                    alt="Profil de l'utilisateur"
                    className="w-full h-full object-cover"
                />
            </div>
        </div>
    </motion.header>
);

const HomeNav = ({ isPosting, setIsPosting, onGoToProfile }: { isPosting: boolean, setIsPosting: (v: boolean) => void, onGoToProfile: () => void }) => (
    <motion.nav
        initial={{ opacity: 0, y: ANIM_Y_NAV }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 200, damping: 20, delay: 0.2 }}
        className={"fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-md border-t " +
            "border-gray-100 px-10 py-4 flex justify-between items-center rounded-t-[40px] " +
            "shadow-[0_-5px_20px_rgba(0,0,0,0.05)] z-40"}
    >
        <div
            className="flex flex-col items-center gap-1 text-brand cursor-pointer"
            onClick={() => { try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, 0); } }}
        >
            <div className="bg-brand-light p-2 rounded-xl"><LayoutGrid size={24} /></div>
            <span className="text-[10px] font-medium">Fil</span>
        </div>
        <motion.button
            animate={{ rotate: isPosting ? 45 : 0 }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            transition={{ type: 'spring', stiffness: ANIM_SPRING_STIFF, damping: ANIM_SPRING_DAMP }}
            onClick={() => setIsPosting(true)}
            className={"absolute -top-8 left-1/2 -translate-x-1/2 w-16 h-16 bg-brand-peach text-white " +
                "rounded-full flex items-center justify-center shadow-lg shadow-brand-peach/40 " +
                "border-4 border-white active:scale-95 transition-colors"}
        >
            <Plus size={32} />
        </motion.button>
        <div onClick={onGoToProfile} className="flex flex-col items-center gap-1 text-gray-300 hover:text-brand transition-colors cursor-pointer">
            <div className="p-2"><UserIcon size={24} /></div>
            <span className="text-[10px] font-medium">Profil</span>
        </div>
    </motion.nav>
);

export function HomePage() {
    const [refreshKey, setRefreshKey] = useState(0);
    const [isPosting, setIsPosting] = useState(false);
    const [currentUserAvatar, setCurrentUserAvatar] = useState<string | null>(null);
    const [isRefreshing, setIsRefreshing] = useState(false);

    // NOUVEAU STATUT : global ou following
    const [feedType, setFeedType] = useState<'global' | 'following'>('global');

    const [autoRefresh] = useState(() => localStorage.getItem('autoRefresh') === 'true');
    const navigate = useNavigate();
    const currentUserId = localStorage.getItem('userId');

    const fetchUserProfile = useCallback(async () => {
        if (!currentUserId) return;
        const response = await fetch(`${API_URL}/profiles/${currentUserId}`, { headers: getAuthHeaders() });
        if (!response.ok) throw new Error('Erreur HTTP');
        const data = await response.json();
        if (data?.avatar) setCurrentUserAvatar(data.avatar);
    }, [currentUserId]);

    useEffect(() => {
        fetchUserProfile().catch(err => console.error('Erreur profil:', err));
    }, [fetchUserProfile]);

    const handleRefresh = () => {
        setIsRefreshing(true);
        setRefreshKey(prev => prev + 1);
        try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, 0); }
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
        try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, 0); }
    };

    const goToMyProfile = () => currentUserId && navigate(`/profil/${currentUserId}`);
    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('userId');
        navigate('/login');
    };

    return (
        <div className="min-h-screen bg-white pb-24 font-sans">
            <HomeHeader
                onRefresh={handleRefresh}
                isRefreshing={isRefreshing}
                onLogout={handleLogout}
                onGoToProfile={goToMyProfile}
                avatar={currentUserAvatar}
            />

            <main className="px-4 pt-6 max-w-2xl mx-auto">
                {/* --- TOGGLE FEED TYPE --- */}
                <div className="flex justify-center mb-6">
                    <div className="bg-gray-100 p-1 rounded-full inline-flex">
                        <button
                            onClick={() => setFeedType('global')}
                            className={`px-6 py-2 rounded-full text-sm font-semibold transition-all ${
                                feedType === 'global'
                                    ? 'bg-white text-brand shadow-sm'
                                    : 'text-gray-500 hover:text-gray-700'
                            }`}
                        >
                            Pour vous
                        </button>
                        <button
                            onClick={() => setFeedType('following')}
                            className={`px-6 py-2 rounded-full text-sm font-semibold transition-all ${
                                feedType === 'following'
                                    ? 'bg-white text-brand shadow-sm'
                                    : 'text-gray-500 hover:text-gray-700'
                            }`}
                        >
                            Abonnements
                        </button>
                    </div>
                </div>

                <PostList refreshKey={refreshKey} feedType={feedType} />
            </main>

            <AnimatePresence>
                {isPosting && (
                    <CreatePostForm
                        currentUserAvatar={currentUserAvatar}
                        onPostCreated={handlePostCreated}
                        onClose={() => setIsPosting(false)}
                    />
                )}
            </AnimatePresence>

            <HomeNav isPosting={isPosting} setIsPosting={setIsPosting} onGoToProfile={goToMyProfile} />
        </div>
    );
}