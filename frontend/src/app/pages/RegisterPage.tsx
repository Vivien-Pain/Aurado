import { useState } from 'react';
import { Input } from '../components/ui/input';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Lock, Eye } from 'lucide-react';
import { API_URL } from '../../lib/api';
import { motion } from 'motion/react';

const PASSWORD_RULES = [
    { regex: /.{8,}/, text: 'Au moins 8 caractères' },
    { regex: /[A-Z]/, text: 'Une majuscule' },
    { regex: /[a-z]/, text: 'Une minuscule' },
    { regex: /[0-9]/, text: 'Un chiffre' },
    { regex: /[@$!%*?&_#-]/, text: 'Un caractère spécial (@$!%*?&_#-)' }
];

const getPasswordStrength = (pass: string) => {
    return PASSWORD_RULES.filter(rule => rule.regex.test(pass)).length;
};

const PasswordStrengthBar = ({ score }: { score: number }) => (
    <div className="mt-3 px-2 flex gap-1 h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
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

interface FormFieldProps {
    label: string;
    icon: React.ReactNode;
    type?: string;
    placeholder: string;
    value: string;
    onChange: (value: string) => void;
    showPassword?: boolean;
    onTogglePassword?: () => void;
    children?: React.ReactNode;
}

const FormField = ({ label, icon, type = 'text', placeholder, value, onChange, showPassword, onTogglePassword, children }: FormFieldProps) => (
    <label className="relative block">
        <span className="absolute -top-2.5 left-4 bg-white px-2 text-xs text-gray-400 z-10">{label}</span>
        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">{icon}</span>
        <Input
            required
            type={type}
            placeholder={placeholder}
            className="pl-11 h-12 rounded-2xl border-gray-200 focus:border-brand focus:ring-0 placeholder:text-gray-300 shadow-none"
            value={value}
            onChange={(e) => onChange(e.target.value)}
        />
        {onTogglePassword && (
            <button
                type="button"
                onClick={onTogglePassword}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
            >
                <Eye className="w-4 h-4" />
            </button>
        )}
        {children}
    </label>
);

export default function RegisterPage() {
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        email: '',
        username: '',
        password: '',
        confirmPassword: ''
    });
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [showPass, setShowPass] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);

    const strengthScore = getPasswordStrength(formData.password);
    const isPasswordValid = strengthScore === PASSWORD_RULES.length;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        if (formData.password !== formData.confirmPassword) {
            return setError('Les mots de passe ne correspondent pas.');
        }

        if (!isPasswordValid) {
            return setError('Le mot de passe est trop faible.');
        }

        setLoading(true);
        try {
            const response = await fetch(`${API_URL}/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email: formData.email,
                    username: formData.username,
                    password: formData.password
                })
            });

            const data = await response.json();
            if (!response.ok) {
                const errorMessage = data.errors?.[0] || data.message || "Erreur lors de l'inscription.";
                throw new Error(errorMessage);
            }

            navigate('/login');
        } catch (err: unknown) {
            if (err instanceof Error) {
                setError(err.message);
            } else {
                setError('Erreur réseau ou inconnue.');
            }
        } finally {
            setLoading(false);
        }
    };


    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-white p-6 font-sans">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="w-full max-w-[350px] space-y-10"
            >
                <h1 className="text-3xl font-bold text-gray-800 text-left">Créer un compte</h1>
                <motion.form
                    onSubmit={handleSubmit}
                    className="space-y-6"
                    animate={error ? { x: [-10, 10, -10, 10, 0] } : {}}
                    transition={{ duration: 0.4 }}
                >
                    {error && <div className="text-red-500 text-sm font-medium text-center bg-red-50 p-3 rounded-lg border border-red-100">{error}</div>}
                    <FormField
                        label="Nom d'utilisateur"
                        icon={<User className="w-4 h-4" />}
                        placeholder="@johndoe"
                        value={formData.username}
                        onChange={(username) => setFormData({ ...formData, username })}
                    />
                    <FormField
                        label="Email"
                        icon={<Mail className="w-4 h-4" />}
                        type="email"
                        placeholder="exemple@mail.com"
                        value={formData.email}
                        onChange={(email) => setFormData({ ...formData, email })}
                    />
                    <FormField
                        label="Mot de passe"
                        icon={<Lock className="w-4 h-4" />}
                        type={showPass ? "text" : "password"}
                        placeholder="••••••••"
                        value={formData.password}
                        onChange={(password) => setFormData({ ...formData, password })}
                        showPassword={showPass}
                        onTogglePassword={() => setShowPass(!showPass)}
                    >
                        {formData.password && <PasswordStrengthBar score={strengthScore} />}
                    </FormField>
                    <FormField
                        label="Confirmer Mot de passe"
                        icon={<Lock className="w-4 h-4" />}
                        type={showConfirm ? "text" : "password"}
                        placeholder="••••••••"
                        value={formData.confirmPassword}
                        onChange={(confirmPassword) => setFormData({ ...formData, confirmPassword })}
                        showPassword={showConfirm}
                        onTogglePassword={() => setShowConfirm(!showConfirm)}
                    />

                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.95 }}
                        disabled={loading || !isPasswordValid}
                        type="submit"
                        className="w-full h-14 rounded-full flex items-center justify-center bg-brand hover:bg-brand-hover disabled:bg-gray-300 disabled:opacity-50 text-white text-lg font-medium shadow-lg shadow-gray-200 transition-all"
                    >
                        {loading ? "Création..." : "Créer un compte"}
                    </motion.button>
                    <p className="text-center text-sm text-gray-400">Déjà membre ? <Link to="/login" className="text-brand font-medium hover:underline">Se Connecter</Link></p>
                </motion.form>
            </motion.div>
        </div>
    );
}