import { Link } from 'react-router-dom';

interface FormattedContentProps {
    content: string;
}

export function FormattedContent({ content }: FormattedContentProps) {
    if (!content) return null;

    const parts = content.split(/(#[a-zA-Z0-9_À-ÿ]+|@[a-zA-Z0-9_]+)/g);

    return (
        <p className="text-gray-800 leading-relaxed text-sm whitespace-pre-wrap">
            {parts.map((part, index) => {
                if (part.startsWith('@')) {
                    const username = part.slice(1);
                    return (
                        <Link
                            key={index}
                            to={`/profil/${username}`}
                            className="text-blue-500 hover:underline font-semibold"
                            onClick={(e) => e.stopPropagation()}
                        >
                            {part}
                        </Link>
                    );
                }
                if (part.startsWith('#')) {
                    return (
                        <Link
                            key={index}
                            to={`/?q=${encodeURIComponent(part)}`}
                            className="text-blue-500 hover:underline font-semibold"
                            onClick={(e) => e.stopPropagation()}
                        >
                            {part}
                        </Link>
                    );
                }
                return <span key={index}>{part}</span>;
            })}
        </p>
    );
}