/* eslint-disable react-refresh/only-export-components */
export const PASSWORD_RULES = [
    { regex: /.{8,}/, text: 'Au moins 8 caractères' },
    { regex: /[A-Z]/, text: 'Une majuscule' },
    { regex: /[a-z]/, text: 'Une minuscule' },
    { regex: /[0-9]/, text: 'Un chiffre' },
    { regex: /[@$!%*?&_#-]/, text: 'Un caractère spécial (@$!%*?&_#-)' }
];

export const getPasswordStrength = (pass: string) => {
    return PASSWORD_RULES.filter(rule => rule.regex.test(pass)).length;
};

interface PasswordStrengthBarProps {
    score: number;
}

export function PasswordStrengthBar({ score }: PasswordStrengthBarProps) {
    return (
        <div className="mt-3 px-2 flex gap-1 h-1.5 w-full bg-gray-100 rounded-full overflow-hidden" aria-label={`Force du mot de passe : ${score} sur 5`} role="progressbar" aria-valuenow={score} aria-valuemin={0} aria-valuemax={5}>
            {[1, 2, 3, 4, 5].map((level) => {
                let bgColor = 'bg-transparent';
                if (score >= level) {
                    if (score === 5) bgColor = 'bg-emerald-500';
                    else if (score >= 3) bgColor = 'bg-yellow-400';
                    else bgColor = 'bg-red-400';
                }
                return <div key={level} className={`h-full flex-1 transition-all duration-300 ${bgColor}`} />;
            })}
        </div>
    );
}