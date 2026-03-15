import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import { Button } from "../ui/button";
import { CalendarDays, MapPin, Link as LinkIcon } from "lucide-react";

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
            <div className="h-40 w-full bg-gradient-to-b from-[#e8d7cc] to-[#d4c4b8] relative">
                {profile.banner && (
                    <img src={profile.banner} alt="Bannière" className="w-full h-full object-cover" />
                )}
            </div>

            <div className="flex flex-col items-center px-4 sm:px-6 py-6">
                <Avatar className="w-[100px] h-[100px] sm:w-[120px] sm:h-[120px] border-4 border-white rounded-full -mt-[50px] sm:-mt-[60px] bg-white shadow-lg">
                    {profile.avatar && (
                        <AvatarImage src={profile.avatar} alt={profile.displayName} className="object-cover" />
                    )}
                    <AvatarFallback className="text-4xl sm:text-5xl bg-[#d4c4b8] text-white font-bold">
                        {profile.displayName?.charAt(0)?.toUpperCase() || profile.email?.charAt(0)?.toUpperCase() || 'U'}
                    </AvatarFallback>
                </Avatar>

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
                        <Button className="rounded-full font-semibold bg-[#c4a080] hover:bg-[#b89070] text-white px-8 py-2">
                            Modifier le profil
                        </Button>
                    ) : (
                        <Button
                            className={`rounded-full font-semibold px-8 py-2 ${
                                profile.isFollowing
                                    ? 'bg-[#82a098] hover:bg-[#6b8a82] text-white'
                                    : 'bg-[#82a098] hover:bg-[#6b8a82] text-white'
                            }`}
                            onClick={onToggleFollow}
                        >
                            {profile.isFollowing ? 'Ne plus suivre' : 'Suivre'}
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
                                    className="text-[#82a098] hover:underline"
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
            </div>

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