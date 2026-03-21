import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import { CalendarDays, MapPin, Link as LinkIcon, UserPlus, UserMinus, Ban } from "lucide-react";
import { motion } from "motion/react";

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
    postsCount?: number;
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

const getInitials = (name: string): string => {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
        return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase() || '?';
};

export function ProfileHeader({ profile, isOwnProfile, onToggleFollow, onToggleBlock, onOpenEdit }: ProfileHeaderProps) {
    const joinedDate = getJoinedDate(profile.createdAt);
    const displayName = getDisplayName(profile);
    const initials = getInitials(displayName);
    const websiteUrl = getWebsiteUrl(profile.website);

    const avatarSrc = profile.avatar;

    const bannerClass = "h-40 w-full bg-gradient-to-b from-banner-from to-banner-to relative";
    const avatarClass = "w-[100px] h-[100px] sm:w-[120px] sm:h-[120px] border-4 " +
        "border-white rounded-full -mt-[50px] sm:-mt-[60px] bg-white shadow-lg";

    return (
        <div className="bg-white">
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.8 }}
                className={bannerClass}
            >
                {profile.banner && <img src={profile.banner} alt="Bannière" className="w-full h-full object-cover" />}
            </motion.div>

            <motion.div
                initial={{ opacity: 0, y: ANIMATION_Y }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="flex flex-col items-center px-4 sm:px-6 py-6"
            >
                <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 200, damping: 15, delay: 0.2 }}
                >
                    <Avatar className={avatarClass}>
                        {avatarSrc ? (
                            <AvatarImage src={avatarSrc} alt={displayName} />
                        ) : (
                            <AvatarFallback className="text-4xl sm:text-5xl bg-brand text-white font-bold">
                                {initials}
                            </AvatarFallback>
                        )}
                    </Avatar>
                </motion.div>

                <div className="mt-4 text-center">
                    <h1 className="text-2xl font-bold text-gray-900">{displayName}</h1>
                </div>

                {profile.bio && (
                    <div className="mt-3 text-gray-700 text-[14px] leading-relaxed text-center max-w-xs">
                        <p>{profile.bio}</p>
                    </div>
                )}

                <div className="mt-4 flex gap-3 justify-center items-center">
                    {!isOwnProfile ? (
                        <>
                            <button
                                type="button"
                                onClick={onToggleFollow}
                                className="rounded-full font-medium px-5 py-2 bg-[#7a9d94] hover:bg-[#688a81] text-white flex items-center gap-2 transition-all duration-200"
                            >
                                {profile.isFollowing ? <UserMinus size={18} /> : <UserPlus size={18} />}
                                {profile.isFollowing ? 'Ne plus suivre' : 'Suivre'}
                            </button>
                            <button
                                type="button"
                                onClick={onToggleBlock}
                                className="rounded-full font-medium px-5 py-2 bg-white text-[#d68a7a] border border-[#d68a7a] hover:bg-[#fff5f3] flex items-center gap-2 transition-all duration-200"
                            >
                                <Ban size={18} />
                                {profile.isBlocked ? 'Débloquer' : 'Bloquer'}
                            </button>
                        </>
                    ) : (
                        <button
                            type="button"
                            onClick={onOpenEdit}
                            className="rounded-full font-semibold bg-brand-sand hover:bg-brand-sand-hover text-white px-8 py-2 inline-flex items-center justify-center cursor-pointer transition-all duration-200 hover:scale-105 active:scale-95"
                        >
                            Modifier le profil
                        </button>
                    )}
                </div>

                <div className="mt-4 text-center">
                    <p className="text-2xl font-bold text-gray-900">{profile.postsCount ?? 0}</p>
                    <p className="text-gray-500 text-[14px]">Posts</p>
                </div>

                {(profile.location || profile.website || joinedDate) && (
                    <div className="flex flex-col gap-2 text-gray-500 text-[14px] mt-4 text-center">
                        {profile.location && (
                            <div className="flex items-center justify-center gap-1.5">
                                <MapPin size={16} />
                                <span>{profile.location}</span>
                            </div>
                        )}
                        {profile.website && (
                            <div className="flex items-center justify-center gap-1.5">
                                <LinkIcon size={16} />
                                <a href={websiteUrl} target="_blank" rel="noreferrer" className="text-brand hover:underline">
                                    {profile.website.replace(/^https?:\/\//, '')}
                                </a>
                            </div>
                        )}
                        {joinedDate && (
                            <div className="flex items-center justify-center gap-1.5">
                                <CalendarDays size={16} />
                                <span>A rejoint en {joinedDate}</span>
                            </div>
                        )}
                    </div>
                )}
            </motion.div>

            <div className="flex justify-center gap-8 text-[14px] border-t border-gray-100 py-4">
                <div className="text-center">
                    <p className="font-bold text-gray-900">{profile.followingCount ?? 0}</p>
                    <p className="text-gray-500">abonnements</p>
                </div>
                <div className="text-center">
                    <p className="font-bold text-gray-900">{profile.followersCount ?? 0}</p>
                    <p className="text-gray-500">abonnés</p>
                </div>
            </div>
        </div>
    );
}