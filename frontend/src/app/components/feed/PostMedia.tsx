import { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { getMediaUrl } from '../../../lib/formatters';

interface PostMediaProps {
    mediaUrls: string[];
}

export const PostMedia = ({ mediaUrls }: PostMediaProps) => {
    const [mediaError, setMediaError] = useState(false);

    if (!mediaUrls || mediaUrls.length === 0) return null;

    return (
        <div className={`mt-4 grid gap-2 ${mediaUrls.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
            {mediaError ? (
                <div className="flex flex-col items-center py-8 text-gray-400 col-span-full">
                    <AlertCircle size={24} />
                    <p className="text-xs mt-2">Média indisponible</p>
                </div>
            ) : (
                mediaUrls.map((url, index) => {
                    const fullUrl = getMediaUrl(url);
                    return (
                        <div key={index} className="rounded-2xl overflow-hidden bg-gray-50 border border-gray-100 flex justify-center items-center">
                            {fullUrl.match(/\.(mp4|webm|ogg)$/i) ? (
                                <video controls className="w-full max-h-96 object-cover">
                                    <source src={fullUrl} />
                                </video>
                            ) : (
                                <img
                                    src={fullUrl}
                                    alt={`Média ${index}`}
                                    className="w-full max-h-96 object-cover"
                                    onError={() => setMediaError(true)}
                                />
                            )}
                        </div>
                    );
                })
            )}
        </div>
    );
};