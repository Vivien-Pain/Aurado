import { useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import { Button } from "../ui/button";
import { CalendarDays, MapPin, Link as LinkIcon, UserPlus, UserMinus, Ban, AlertCircle, Unlock, Lock } from "lucide-react";
import { motion } from "motion/react";
import { getInitials } from "../../../lib/formatters";

const ANIMATION_Y = 20;

interface UserProfile {
    avatar?: string;
    displayName?: string;
    email?: string;
    bio?: string;
    location?: string;
    website?: string;
    createdAt?: string | Date;
    banner?: string;
    isFollowing?: boolean;
    isBlocked?: boolean;
    isReadOnly?: boolean;
    postsCount?: number;
    retweetsCount?: number; // Ajouté ici
    followingCount?: number;
    followersCount?: number;
}

interface ProfileHeaderProps {
    profile: UserProfile;
    isOwnProfile: boolean;
    onToggleFollow: () => void;
    onToggleBlock: () => void;
    onOpenEdit?: () => void;
}

const getJoinedDate = (date?: string | Date) => {
    if (!date) return null;
    return new Date(date.toString()).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
};

const getWebsiteUrl = (website?: string) => {
    if (!website) return '#';
    return website.startsWith('http') ? website : `https://${website}`;
};

const getDisplayName = (profile: UserProfile) => {
    if (profile.displayName) return profile.displayName;
    if (profile.email) return profile.email.split('@')[0];
    return 'Utilisateur';
};

export function ProfileHeader({ profile, isOwnProfile, onToggleFollow, onToggleBlock, onOpenEdit }: ProfileHeaderProps) {
    const [avatarError, setAvatarError] = useState(false);
    const [bannerError, setBannerError] = useState(false);

    const joinedDate = getJoinedDate(profile.createdAt);
    const displayName = getDisplayName(profile);
    const initials = getInitials(displayName);
    const websiteUrl = getWebsiteUrl(profile.website);

    const bannerClass = "h-40 w-full bg-gradient-to-b from-gray-200 to-gray-300 relative overflow-hidden";

    return (
        <section className="bg-white" aria-labelledby="profile-name">
            <motion.figure initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8 }} className={bannerClass}>
                {profile.banner && !bannerError ? (
                    <img
                        src={profile.banner}
                        alt="Bannière du profil"
                        className="w-full h-full object-cover"
                        onError={() => setBannerError(true)}
                    />
                ) : (
                    <div className="w-full h-full bg-gradient-to-r from-brand-sand to-brand-peach opacity-40 flex items-center justify-center">
                        {bannerError && <span className="text-xs font-medium text-gray-600 bg-white/50 px-2 py-1 rounded-full flex items-center gap-1"><AlertCircle size={12}/> Bannière indisponible</span>}
                    </div>
                )}
            </motion.figure>

            <motion.div initial={{ opacity: 0, y: ANIMATION_Y }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="flex flex-col items-center px-4 sm:px-6 py-6">
                <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 200, damping: 15, delay: 0.2 }} className="relative">
                    <Avatar size="profile" className="border-4 border-white -mt-12 sm:-mt-16 bg-white shadow-lg">
                        {profile.avatar && !avatarError ? (
                            <AvatarImage
                                src={profile.avatar}
                                alt={`Avatar de ${displayName}`}
                                onError={() => setAvatarError(true)}
                            />
                        ) : null}
                        <AvatarFallback className="text-4xl sm:text-5xl bg-brand text-white font-bold">
                            {initials}
                        </AvatarFallback>
                    </Avatar>
                </motion.div>

                <div className="mt-4 text-center">
                    <h1 id="profile-name" className="text-2xl font-bold text-gray-900 flex items-center justify-center gap-2">
                        {displayName}
                    </h1>
                    {profile.isReadOnly && (
                        <span className="inline-flex items-center gap-1 mt-1 bg-amber-100 text-amber-700 text-xs font-semibold px-2.5 py-0.5 rounded-full">
                            <Lock size={12} /> Lecture seule
                        </span>
                    )}
                </div>

                {profile.bio && (
                    <div className="mt-3 text-gray-700 text-sm leading-relaxed text-center max-w-xs">
                        <p>{profile.bio}</p>
                    </div>
                )}

                <div className="mt-4 flex gap-3 justify-center items-center w-full">
                    {!isOwnProfile ? (
                        <>
                            {profile.isBlocked ? (
                                <Button
                                    onClick={onToggleBlock}
                                    variant="destructive"
                                    className="rounded-full px-8 animate-in fade-in zoom-in duration-300"
                                >
                                    <Unlock size={18} className="mr-2" />
                                    Débloquer pour suivre
                                </Button>
                            ) : (
                                <>
                                    <Button
                                        onClick={onToggleFollow}
                                        variant={profile.isFollowing ? "default" : "default"}
                                        className="rounded-full px-5"
                                        aria-pressed={profile.isFollowing}
                                    >
                                        {profile.isFollowing ? <UserMinus size={18} className="mr-2" /> : <UserPlus size={18} className="mr-2" />}
                                        {profile.isFollowing ? 'Ne plus suivre' : 'Suivre'}
                                    </Button>

                                    <Button
                                        onClick={onToggleBlock}
                                        variant="outline"
                                        className="rounded-full px-5 text-rose-500 border-rose-500 hover:bg-rose-50"
                                    >
                                        <Ban size={18} className="mr-2" />
                                        Bloquer
                                    </Button>
                                </>
                            )}
                        </>
                    ) : (
                        <Button
                            onClick={onOpenEdit}
                            variant="secondary"
                            className="rounded-full px-8 hover:scale-105 active:scale-95 transition-transform"
                        >
                            Modifier le profil
                        </Button>
                    )}
                </div>

                {/* Ajout de la section Retweets à côté des Posts */}
                <div className="mt-4 flex justify-center gap-8">
                    <div className="text-center">
                        <p className="text-2xl font-bold text-gray-900">{profile.postsCount ?? 0}</p>
                        <p className="text-gray-500 text-sm">Posts</p>
                    </div>
                    <div className="text-center">
                        <p className="text-2xl font-bold text-gray-900">{profile.retweetsCount ?? 0}</p>
                        <p className="text-gray-500 text-sm">Retweets</p>
                    </div>
                </div>

                {(profile.location || profile.website || joinedDate) && (
                    <address className="flex flex-col gap-2 text-gray-500 text-sm mt-4 text-center not-italic">
                        {profile.location && <div className="flex items-center justify-center gap-1.5"><MapPin size={16} aria-hidden="true" /><span>{profile.location}</span></div>}
                        {profile.website && <div className="flex items-center justify-center gap-1.5"><LinkIcon size={16} aria-hidden="true" /><a href={websiteUrl} target="_blank" rel="noreferrer" className="text-brand hover:underline">{profile.website.replace(/^https?:\/\//, '')}</a></div>}
                        {joinedDate && <div className="flex items-center justify-center gap-1.5"><CalendarDays size={16} aria-hidden="true" /><span>A rejoint en {joinedDate}</span></div>}
                    </address>
                )}
            </motion.div>

            <dl className="flex justify-center gap-8 text-sm border-t border-gray-100 py-4 m-0">
                <div className="text-center">
                    <dd className="font-bold text-gray-900 m-0">{profile.followingCount ?? 0}</dd>
                    <dt className="text-gray-500">abonnements</dt>
                </div>
                <div className="text-center">
                    <dd className="font-bold text-gray-900 m-0">{profile.followersCount ?? 0}</dd>
                    <dt className="text-gray-500">abonnés</dt>
                </div>
            </dl>
        </section>
    );
}