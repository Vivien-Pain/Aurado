import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ProfileHeader } from "../components/profile/ProfileHeader";
import { ArrowLeft, Loader2 } from "lucide-react";
import { PostList } from "../components/feed/PostList";
import { API_URL, getAuthHeaders } from "../../lib/api";
import { motion } from 'motion/react';

export function ProfilePage() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [profile, setProfile] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const currentUserId = localStorage.getItem('userId');
    const isOwnProfile = currentUserId === id;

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
            <header className="sticky top-0 z-20 bg-white/90 backdrop-blur-md px-4 py-2 flex items-center gap-6 border-b border-gray-100">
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