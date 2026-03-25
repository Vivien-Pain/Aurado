import { useState } from 'react';
import { AlertCircle } from 'lucide-react';

interface PostMediaProps {
    mediaUrls: string[];
    baseUrl: string;
}

export const PostMedia = ({ mediaUrls, baseUrl }: PostMediaProps) => {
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
                mediaUrls.map((url, index) => (
                    <div key={index} className="rounded-2xl overflow-hidden bg-gray-50 border border-gray-100 flex justify-center items-center">
                        {url.match(/\.(mp4|webm|ogg)$/i) ? (
                            <video controls className="w-full max-h-96 object-cover">
                                <source src={`${baseUrl}${url}`} />
                            </video>
                        ) : (
                            <img
                                src={`${baseUrl}${url}`}
                                alt={`Média ${index}`}
                                className="w-full max-h-96 object-cover"
                                onError={() => setMediaError(true)}
                            />
                        )}
                    </div>
                ))
            )}
        </div>
    );
};