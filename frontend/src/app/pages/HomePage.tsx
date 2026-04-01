// app/pages/HomePage.tsx
import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { PostList } from '../components/feed/PostList';
import CreatePostForm from '../components/feed/CreatePostForm';
import { Button } from '../components/ui/button';
import { getUserProfile, getNotifications, markNotificationAsRead, deleteNotification, type NotificationItem } from '../../lib/api';
import { useAuth } from '../../lib/AuthContext';
import { AnimatePresence } from 'motion/react';
import { HomeHeader } from '../components/home/HomeHeader';
import { HomeNav } from '../components/home/HomeNav';

const REFRESH_MS = 60000;

export function HomePage() {
    const [searchParamsUrl, setSearchParamsUrl] = useSearchParams();
    const navigate = useNavigate();
    const { userId: currentUserId, logout, isReadOnly } = useAuth();

    const [refreshKey, setRefreshKey] = useState(0);
    const [isPosting, setIsPosting] = useState(false);
    const [currentUserAvatar, setCurrentUserAvatar] = useState<string | null>(null);
    const [currentUserName, setCurrentUserName] = useState<string | null>(null);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [feedType, setFeedType] = useState<'global' | 'following'>('global');
    const [autoRefresh] = useState(() => localStorage.getItem('autoRefresh') === 'true');

    const [notifications, setNotifications] = useState<NotificationItem[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);

    const [searchParams, setSearchParams] = useState<{ q?: string; date?: string; type?: string } | undefined>(
        searchParamsUrl.get('q') ? { q: searchParamsUrl.get('q') as string } : undefined
    );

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
            console.error("Erreur lors de la récupération du profil", error);
        }
    }, [currentUserId]);

    const fetchUserNotifications = useCallback(async () => {
        if (!currentUserId) return;
        try {
            const data = await getNotifications();
            setNotifications(data);
            setUnreadCount(data.filter((n: NotificationItem) => !n.isRead).length);
        } catch (error) {
            console.error("Erreur lors de la récupération des notifications", error);
        }
    }, [currentUserId]);

    useEffect(() => {
        fetchUserProfile().catch(() => {});
    }, [fetchUserProfile]);

    useEffect(() => {
        fetchUserNotifications().catch(() => {});
    }, [fetchUserNotifications, refreshKey]);

    useEffect(() => {
        const query = searchParamsUrl.get('q');
        if (query) {
            setSearchParams({ q: query });
            setFeedType('global');
            setRefreshKey(prev => prev + 1);
        } else if (searchParams?.q) {
            setSearchParams(undefined);
            setRefreshKey(prev => prev + 1);
        }
    }, [searchParamsUrl]);

    const handleRefresh = () => {
        setIsRefreshing(true);
        setRefreshKey(prev => prev + 1);
        setSearchParams(undefined);
        setSearchParamsUrl({});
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

    const handleSearch = (params: { q: string; follows: string; location: string; date: string }) => {
        if (params.q) {
            setSearchParamsUrl({ q: params.q });
        } else {
            setSearchParamsUrl({});
        }

        setSearchParams({
            q: params.q,
            date: params.date !== 'any' ? params.date : undefined,
        });

        setFeedType(params.follows === 'follows' ? 'following' : 'global');
        setRefreshKey(prev => prev + 1);
    };

    const handleMarkAsRead = async (id: number) => {
        setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
        setUnreadCount(prev => Math.max(0, prev - 1));

        try {
            await markNotificationAsRead(id);
        } catch (error) {
            console.error("Impossible de marquer la notification comme lue.", error);
        }
    };

    const handleDeleteNotification = async (id: number) => {
        const notifToDelete = notifications.find(n => n.id === id);

        setNotifications(prev => prev.filter(n => n.id !== id));

        if (notifToDelete && !notifToDelete.isRead) {
            setUnreadCount(prev => Math.max(0, prev - 1));
        }

        try {
            await deleteNotification(id);
        } catch (error) {
            console.error("Impossible de supprimer la notification.", error);
        }
    };

    return (
        <div className="min-h-screen bg-white pb-24 font-sans">
            <HomeHeader
                onRefresh={handleRefresh}
                isRefreshing={isRefreshing}
                onLogout={handleLogout}
                onGoToProfile={goToMyProfile}
                avatar={currentUserAvatar}
                displayName={currentUserName}
                onSearch={handleSearch}
                initialQuery={searchParams?.q || ''}
                notifications={notifications}
                unreadCount={unreadCount}
                onMarkAsRead={handleMarkAsRead}
                onDeleteNotification={handleDeleteNotification}
            />
            <main className="px-4 pt-6 max-w-2xl mx-auto">
                {!searchParams?.q && !searchParams?.date && (
                    <fieldset className="flex justify-center mb-6 border-none p-0">
                        <legend className="sr-only">Filtrer le fil d'actualité</legend>
                        <div className="bg-gray-100 p-1 rounded-full inline-flex gap-1" role="group">
                            <Button variant={feedType === 'global' ? 'default' : 'ghost'} onClick={() => { setFeedType('global'); setRefreshKey(prev => prev+1); }} className={`rounded-full px-6 transition-all ${feedType === 'global' ? 'shadow-sm' : 'text-gray-500 hover:text-gray-900'}`}>Pour vous</Button>
                            <Button variant={feedType === 'following' ? 'default' : 'ghost'} onClick={() => { setFeedType('following'); setRefreshKey(prev => prev+1); }} className={`rounded-full px-6 transition-all ${feedType === 'following' ? 'shadow-sm' : 'text-gray-500 hover:text-gray-900'}`}>Abonnements</Button>
                        </div>
                    </fieldset>
                )}

                {searchParams?.q && (
                    <div className="mb-6 flex items-center justify-between bg-gray-50 px-4 py-3 rounded-2xl border border-gray-100">
                        <p className="text-sm font-medium text-gray-700">
                            Résultats pour <span className="font-bold text-brand">"{searchParams.q}"</span>
                        </p>
                        <Button variant="ghost" size="sm" onClick={handleRefresh} className="text-gray-500 hover:text-gray-900">
                            Effacer
                        </Button>
                    </div>
                )}

                <PostList refreshKey={refreshKey} feedType={feedType} searchParams={searchParams} />
            </main>
            <AnimatePresence>
                {isPosting && !isReadOnly && (
                    <CreatePostForm currentUserAvatar={currentUserAvatar} currentUserName={currentUserName || undefined} onPostCreated={handlePostCreated} onClose={() => setIsPosting(false)} />
                )}
            </AnimatePresence>
            <HomeNav isPosting={isPosting} setIsPosting={setIsPosting} onGoToProfile={goToMyProfile} isReadOnly={isReadOnly} />
        </div>
    );
}