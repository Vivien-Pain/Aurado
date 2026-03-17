import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { PostList } from '../components/feed/PostList';
import CreatePostForm from '../components/feed/CreatePostForm';
import { LayoutGrid, User as UserIcon, Plus, LogOut, RefreshCw } from 'lucide-react';
import { API_URL, getAuthHeaders } from '../../lib/api';
import { motion, AnimatePresence } from 'motion/react';

export function HomePage() {
    const [refreshKey, setRefreshKey] = useState(0);
    const [isPosting, setIsPosting] = useState(false);
    const [currentUserAvatar, setCurrentUserAvatar] = useState<string | null>(null);

    // Nouveaux états pour le rafraîchissement manuel
    const [isRefreshing, setIsRefreshing] = useState(false);

    // On lit simplement le paramètre depuis le localStorage (défini dans le profil)
    const [autoRefresh] = useState(() => localStorage.getItem('autoRefresh') === 'true');

    const navigate = useNavigate();
    const currentUserId = localStorage.getItem('userId');

    // Récupération de l'avatar au chargement
    useEffect(() => {
        if (currentUserId) {
            fetch(`${API_URL}/profiles/${currentUserId}`, {
                headers: getAuthHeaders()
            })
                .then(res => {
                    if (!res.ok) throw new Error("Erreur HTTP " + res.status);
                    return res.json();
                })
                .then(data => {
                    if (data && data.avatar) {
                        setCurrentUserAvatar(data.avatar);
                    }
                })
                .catch(err => console.error("Erreur de récupération du profil:", err));
        }
    }, [currentUserId]);

    // --- LOGIQUE DE RAFRAÎCHISSEMENT ---
    const handleRefresh = () => {
        setIsRefreshing(true);
        setRefreshKey(prev => prev + 1);
        window.scrollTo({ top: 0, behavior: 'smooth' });

        // On arrête l'animation de rotation après 1 seconde
        setTimeout(() => setIsRefreshing(false), 1000);
    };

    // Rafraîchissement automatique toutes les 30 secondes si activé dans les paramètres du profil
    useEffect(() => {
        if (autoRefresh) {
            const interval = setInterval(() => {
                setRefreshKey(prev => prev + 1);
            }, 30000); // 30000 ms = 30 secondes
            return () => clearInterval(interval);
        }
    }, [autoRefresh]);

    const handlePostCreated = () => {
        setRefreshKey(prev => prev + 1);
        window.scrollTo({top: 0, behavior: 'smooth'});
    };

    const goToMyProfile = () => {
        if (currentUserId) {
            navigate(`/profil/${currentUserId}`);
        } else {
            alert("Erreur : l'ID de l'utilisateur n'est pas sauvegardé dans le localStorage !");
        }
    };

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('userId');
        navigate('/login');
    };

    return (
        <div className="min-h-screen bg-white pb-24 font-sans">
            <motion.header
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="px-6 pt-10 pb-4 flex justify-between items-end border-b border-gray-100 mx-4"
            >
                <div>
                    <p className="text-gray-400 text-sm">Bienvenue</p>
                    <h1 className="text-4xl font-serif font-bold text-gray-800 tracking-tight">Aurado</h1>
                </div>

                <div className="flex items-center gap-2 sm:gap-4">

                    {/* Bouton Rafraîchir Manuel (On garde celui-ci pour forcer un refresh quand on veut) */}
                    <button
                        onClick={handleRefresh}
                        className="p-2 text-gray-400 hover:text-brand hover:bg-gray-50 rounded-full transition-all"
                        title="Rafraîchir le fil"
                    >
                        <RefreshCw size={22} className={isRefreshing ? "animate-spin text-brand" : ""} />
                    </button>

                    <button
                        onClick={handleLogout}
                        className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-all"
                        title="Se déconnecter"
                    >
                        <LogOut size={22} />
                    </button>

                    <div
                        onClick={goToMyProfile}
                        className="w-10 h-10 rounded-full bg-brand-light overflow-hidden border border-gray-100 shadow-sm cursor-pointer hover:opacity-80 transition-opacity flex items-center justify-center text-brand font-bold ml-1"
                    >
                        {currentUserAvatar ? (
                            <img src={currentUserAvatar} alt="Mon Profil" className="w-full h-full object-cover"/>
                        ) : (
                            <img src="/image/DefaultProfil.png" alt="Mon Profil" className="w-full h-full object-cover"/>
                        )}
                    </div>
                </div>
            </motion.header>

            <main className="px-4 pt-6 max-w-2xl mx-auto">
                <PostList refreshKey={refreshKey}/>
            </main>

            <AnimatePresence>
                {isPosting && (
                    <CreatePostForm
                        onPostCreated={handlePostCreated}
                        onClose={() => setIsPosting(false)}
                    />
                )}
            </AnimatePresence>

            <motion.nav
                initial={{ opacity: 0, y: 100 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: "spring", stiffness: 200, damping: 20, delay: 0.2 }}
                className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-md border-t border-gray-100 px-10 py-4 flex justify-between items-center rounded-t-[40px] shadow-[0_-5px_20px_rgba(0,0,0,0.05)] z-40"
            >
                <div
                    className="flex flex-col items-center gap-1 text-brand cursor-pointer"
                    onClick={() => window.scrollTo({top: 0, behavior: 'smooth'})}
                >
                    <div className="bg-brand-light p-2 rounded-xl">
                        <LayoutGrid size={24}/>
                    </div>
                    <span className="text-[10px] font-medium">Fil</span>
                </div>

                <motion.button
                    animate={{ rotate: isPosting ? 45 : 0 }}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    transition={{ type: "spring", stiffness: 300, damping: 15 }}
                    onClick={() => setIsPosting(true)}
                    className="absolute -top-8 left-1/2 -translate-x-1/2 w-16 h-16 bg-brand-peach text-white rounded-full flex items-center justify-center shadow-lg shadow-brand-peach/40 border-4 border-white active:scale-95 transition-colors"
                >
                    <Plus size={32}/>
                </motion.button>

                <div
                    onClick={goToMyProfile}
                    className="flex flex-col items-center gap-1 text-gray-300 hover:text-brand transition-colors cursor-pointer"
                >
                    <div className="p-2">
                        <UserIcon size={24}/>
                    </div>
                    <span className="text-[10px] font-medium">Profil</span>
                </div>
            </motion.nav>
        </div>
    );
}