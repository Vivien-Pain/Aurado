import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import { Button } from "../ui/button";
import { CalendarDays, MapPin, Link as LinkIcon } from "lucide-react";
import { motion } from 'motion/react';

interface ProfileHeaderProps {
    profile: any;
    isOwnProfile: boolean;
    onToggleFollow: () => void;
}

export function ProfileHeader({ profile, isOwnProfile, onToggleFollow }: ProfileHeaderProps) {
    const joinedDate = profile.createdAt
        ? new Date(profile.createdAt).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
        : null;

    return (
        <div className="bg-white">
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.8 }}
                className="h-40 w-full bg-gradient-to-b from-banner-from to-banner-to relative"
            >
                {profile.banner && (
                    <img src={profile.banner} alt="Bannière" className="w-full h-full object-cover" />
                )}
            </motion.div>

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="flex flex-col items-center px-4 sm:px-6 py-6"
            >
                <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 200, damping: 15, delay: 0.2 }}
                >
                    <Avatar className="w-[100px] h-[100px] sm:w-[120px] sm:h-[120px] border-4 border-white rounded-full -mt-[50px] sm:-mt-[60px] bg-white shadow-lg">
                        <AvatarImage
                            src={profile.avatar || "/image/DefaultProfil.jpg"}
                            alt={profile.displayName || "Profil"}
                            className="object-cover"
                        />
                        <AvatarFallback className="text-4xl sm:text-5xl bg-banner-to text-white font-bold">
                            {profile.displayName?.charAt(0)?.toUpperCase() || profile.email?.charAt(0)?.toUpperCase() || 'U'}
                        </AvatarFallback>
                    </Avatar>
                </motion.div>

                <div className="mt-4 text-center">
                    <h1 className="text-2xl font-bold text-gray-900">
                        {profile.displayName || profile.email?.split('@')[0]}
                    </h1>
                </div>

                {profile.bio && (
                    <div className="mt-3 text-gray-700 text-[14px] leading-relaxed text-center max-w-xs">
                        <p>{profile.bio}</p>
                    </div>
                )}

                <div className="mt-4">
                    {isOwnProfile ? (
                        <Button asChild className="rounded-full font-semibold bg-brand-sand hover:bg-brand-sand-hover text-white px-8 py-2">
                            <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                                Modifier le profil
                            </motion.button>
                        </Button>
                    ) : (
                        <Button asChild onClick={onToggleFollow} className={`rounded-full font-semibold px-8 py-2 bg-brand hover:bg-brand-hover text-white`}>
                            <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                                {profile.isFollowing ? 'Ne plus suivre' : 'Suivre'}
                            </motion.button>
                        </Button>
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
                                <MapPin size={16} /> <span>{profile.location}</span>
                            </div>
                        )}

                        {profile.website && (
                            <div className="flex items-center justify-center gap-1.5">
                                <LinkIcon size={16} />
                                <a
                                    href={profile.website.startsWith('http') ? profile.website : `https://${profile.website}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-brand hover:underline"
                                >
                                    {profile.website.replace(/^https?:\/\//, '')}
                                </a>
                            </div>
                        )}

                        {joinedDate && (
                            <div className="flex items-center justify-center gap-1.5">
                                <CalendarDays size={16} /> <span>A rejoint en {joinedDate}</span>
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