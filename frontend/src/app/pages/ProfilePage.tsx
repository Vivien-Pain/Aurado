import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ProfileHeader } from "../components/profile/ProfileHeader";
import { ArrowLeft, Loader2, LogOut, Settings, Edit2, Clock } from "lucide-react";
import { PostList } from "../components/feed/PostList";
import { API_URL, getAuthHeaders } from "../../lib/api";
import { motion, AnimatePresence } from 'motion/react';

export function ProfilePage() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [profile, setProfile] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isSettingsMenuOpen, setIsSettingsMenuOpen] = useState(false);

    const [autoRefresh, setAutoRefresh] = useState(() => localStorage.getItem('autoRefresh') === 'true');

    const menuRef = useRef<HTMLDivElement>(null);

    const currentUserId = localStorage.getItem('userId');
    const isOwnProfile = currentUserId === id;

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsSettingsMenuOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                setLoading(true);
                const response = await fetch(`${API_URL}/profiles/${id}`, {
                    method: 'GET',
                    headers: getAuthHeaders()
                });

                if (!response.ok) {
                    throw new Error("Profil introuvable");
                }

                const data = await response.json();
                setProfile(data);
            } catch (err: any) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        if (id) {
            fetchProfile();
        }
    }, [id]);

    const handleToggleFollow = async () => {
        try {
            const response = await fetch(`${API_URL}/profiles/${id}/follow`, {
                method: 'POST',
                headers: getAuthHeaders()
            });

            if (response.ok) {
                const data = await response.json();
                setProfile((prev: any) => ({
                    ...prev,
                    isFollowing: data.isFollowing,
                    followersCount: data.followersCount
                }));
            }
        } catch (error) {
            console.error("Erreur", error);
        }
    };

    const toggleAutoRefresh = () => {
        const newValue = !autoRefresh;
        setAutoRefresh(newValue);
        localStorage.setItem('autoRefresh', String(newValue));
    };

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('userId');
        navigate('/login');
    };

    if (loading) return (
        <div className="flex justify-center items-center min-h-screen">
            <Loader2 className="w-8 h-8 animate-spin text-brand" />
        </div>
    );

    if (error || !profile) return <div className="text-center p-8 text-red-500 font-bold">Erreur : {error}</div>;

    return (
        <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ type: "spring", stiffness: 200, damping: 20 }}
            className="flex-1 w-full max-w-2xl mx-auto border-x border-gray-100 min-h-screen bg-white"
        >
            <header className="sticky top-0 z-20 bg-white/90 backdrop-blur-md px-4 py-2 flex items-center justify-between border-b border-gray-100">
                <div className="flex items-center gap-6">
                    <button
                        onClick={() => navigate(-1)}
                        className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                    >
                        <ArrowLeft size={20} className="text-gray-900" />
                    </button>
                    <div className="flex flex-col">
                        <h2 className="text-xl font-bold text-gray-900 leading-tight">
                            {profile.displayName || profile.email?.split('@')[0]}
                        </h2>
                        <p className="text-[13px] text-gray-500">posts</p>
                    </div>
                </div>

                {isOwnProfile && (
                    <div className="relative" ref={menuRef}>
                        <button
                            onClick={() => setIsSettingsMenuOpen(!isSettingsMenuOpen)}
                            className="p-2 text-gray-500 hover:text-brand hover:bg-gray-50 rounded-full transition-all"
                            title="Paramètres"
                        >
                            <Settings size={22} />
                        </button>

                        <AnimatePresence>
                            {isSettingsMenuOpen && (
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.95, y: -10 }}
                                    animate={{ opacity: 1, scale: 1, y: 0 }}
                                    exit={{ opacity: 0, scale: 0.95, y: -10 }}
                                    transition={{ duration: 0.15 }}
                                    className="absolute right-0 mt-2 w-60 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-50 overflow-hidden"
                                >
                                    <button
                                        onClick={toggleAutoRefresh}
                                        className="w-full flex items-center justify-between px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 transition-colors text-left"
                                    >
                                        <div className="flex items-center gap-3">
                                            <Clock size={18} className={autoRefresh ? "text-brand" : "text-gray-500"} />
                                            <span className="font-medium">Auto-refresh (30s)</span>
                                        </div>
                                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full transition-colors ${autoRefresh ? 'bg-brand-light text-brand' : 'bg-gray-100 text-gray-500'}`}>
                                            {autoRefresh ? 'ON' : 'OFF'}
                                        </span>
                                    </button>

                                    <div className="h-px bg-gray-100 my-1 mx-2"></div>

                                    <button
                                        onClick={() => {
                                            setIsSettingsMenuOpen(false);
                                            console.log("Aller vers la modification du profil");
                                        }}
                                        className="w-full flex items-center gap-3 px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 transition-colors text-left"
                                    >
                                        <Edit2 size={18} className="text-gray-500" />
                                        <span className="font-medium">Modifier profil</span>
                                    </button>

                                    <div className="h-px bg-gray-100 my-1 mx-2"></div>

                                    <button
                                        onClick={handleLogout}
                                        className="w-full flex items-center gap-3 px-4 py-3 text-sm text-red-600 hover:bg-red-50 transition-colors text-left"
                                    >
                                        <LogOut size={18} />
                                        <span className="font-medium">Déconnexion</span>
                                    </button>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                )}
            </header>

            <ProfileHeader
                profile={profile}
                isOwnProfile={isOwnProfile}
                onToggleFollow={handleToggleFollow}
            />

            <div className="pt-6 px-4 pb-20 bg-white min-h-[50vh]">
                <PostList userId={id} />
            </div>
        </motion.div>
    );
}