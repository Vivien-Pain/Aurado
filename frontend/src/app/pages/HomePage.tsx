import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { PostList } from '../components/feed/PostList';
import CreatePostForm from '../components/feed/CreatePostForm';
import { Button } from '../components/ui/button';
import { getUserProfile } from '../../lib/api';
import { useAuth } from '../../lib/AuthContext';
import { AnimatePresence } from 'motion/react';
import { HomeHeader } from '../components/home/HomeHeader';
import { HomeNav } from '../components/home/HomeNav';

const REFRESH_MS = 60000;

export function HomePage() {
    const [refreshKey, setRefreshKey] = useState(0);
    const [isPosting, setIsPosting] = useState(false);
    const [currentUserAvatar, setCurrentUserAvatar] = useState<string | null>(null);
    const [currentUserName, setCurrentUserName] = useState<string | null>(null);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [feedType, setFeedType] = useState<'global' | 'following'>('global');
    const [autoRefresh] = useState(() => localStorage.getItem('autoRefresh') === 'true');
    const navigate = useNavigate();

    const { userId: currentUserId, logout } = useAuth();

    const fetchUserProfile = useCallback(async () => {
        if (!currentUserId) return;

        try {
            const data = await getUserProfile(currentUserId);
            const displayName = data?.displayName || data?.email?.split('@')[0] || 'Utilisateur';
            setCurrentUserName(displayName);

            if (data?.avatar && data.avatar.trim() !== '') {
                setCurrentUserAvatar(data.avatar);
            } else {
                setCurrentUserAvatar(null);
            }
        } catch (error) {
            // Silence is golden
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
        logout();
        navigate('/login');
    };

    return (
        <div className="min-h-screen bg-white pb-24 font-sans">
            <HomeHeader onRefresh={handleRefresh} isRefreshing={isRefreshing} onLogout={handleLogout} onGoToProfile={goToMyProfile} avatar={currentUserAvatar} displayName={currentUserName} />
            <main className="px-4 pt-6 max-w-2xl mx-auto">
                <fieldset className="flex justify-center mb-6 border-none p-0">
                    <legend className="sr-only">Filtrer le fil d'actualité</legend>
                    <div className="bg-gray-100 p-1 rounded-full inline-flex gap-1" role="group">
                        <Button variant={feedType === 'global' ? 'default' : 'ghost'} onClick={() => setFeedType('global')} className={`rounded-full px-6 transition-all ${feedType === 'global' ? 'shadow-sm' : 'text-gray-500 hover:text-gray-900'}`}>Pour vous</Button>
                        <Button variant={feedType === 'following' ? 'default' : 'ghost'} onClick={() => setFeedType('following')} className={`rounded-full px-6 transition-all ${feedType === 'following' ? 'shadow-sm' : 'text-gray-500 hover:text-gray-900'}`}>Abonnements</Button>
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