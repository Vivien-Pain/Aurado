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

const PasswordStrengthBar = ({ score }: { score: number }) => {
    return (
        <div className="mt-3 px-2">
            <div className="flex gap-1 h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
                {[1, 2, 3, 4, 5].map((level) => {
                    let bgColor = 'bg-transparent';
                    if (score >= level) {
                        if (score === 5) bgColor = 'bg-emerald-500';
                        else if (score >= 3) bgColor = 'bg-yellow-400';
                        else bgColor = 'bg-red-400';
                    }
                    return (
                        <div
                            key={level}
                            className={`h-full flex-1 transition-all duration-300 ${bgColor}`}
                        />
                    );
                })}
            </div>
        </div>
    );
};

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

    const baseInputClass = "h-12 rounded-2xl border-gray-200 focus:border-brand " +
        "focus:ring-0 placeholder:text-gray-300 shadow-none";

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
                    {error && (
                        <div className="text-red-500 text-sm font-medium text-center bg-red-50 p-3 rounded-lg border border-red-100">
                            {error}
                        </div>
                    )}
                    <div className="relative">
                        <label className="absolute -top-2.5 left-4 bg-white px-2 text-xs text-gray-400 z-10">
                            Nom d'utilisateur
                        </label>
                        <div className="relative flex items-center">
                            <User className="absolute left-4 w-4 h-4 text-gray-400" />
                            <Input
                                required
                                type="text"
                                placeholder="@johndoe"
                                className={`pl-11 ${baseInputClass}`}
                                value={formData.username}
                                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                            />
                        </div>
                    </div>
                    <div className="relative">
                        <label className="absolute -top-2.5 left-4 bg-white px-2 text-xs text-gray-400 z-10">
                            Email
                        </label>
                        <div className="relative flex items-center">
                            <Mail className="absolute left-4 w-4 h-4 text-gray-400" />
                            <Input
                                required
                                type="email"
                                placeholder="exemple@mail.com"
                                className={`pl-11 ${baseInputClass}`}
                                value={formData.email}
                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            />
                        </div>
                    </div>
                    <div className="relative">
                        <label className="absolute -top-2.5 left-4 bg-white px-2 text-xs text-gray-400 z-10">
                            Mot de passe
                        </label>
                        <div className="relative flex items-center">
                            <Lock className="absolute left-4 w-4 h-4 text-gray-400" />
                            <Input
                                required
                                type={showPass ? "text" : "password"}
                                placeholder="••••••••"
                                className={`px-11 ${baseInputClass}`}
                                value={formData.password}
                                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                            />
                            <button
                                type="button"
                                onClick={() => setShowPass(!showPass)}
                                className="absolute right-4 text-gray-400 hover:text-gray-600"
                            >
                                <Eye className="w-4 h-4" />
                            </button>
                        </div>
                        {formData.password && <PasswordStrengthBar score={strengthScore} />}
                    </div>
                    <div className="relative">
                        <label className="absolute -top-2.5 left-4 bg-white px-2 text-xs text-gray-400 z-10">
                            Confirmer Mot de passe
                        </label>
                        <div className="relative flex items-center">
                            <Lock className="absolute left-4 w-4 h-4 text-gray-400" />
                            <Input
                                required
                                type={showConfirm ? "text" : "password"}
                                placeholder="••••••••"
                                className={`px-11 ${baseInputClass}`}
                                value={formData.confirmPassword}
                                onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                            />
                            <button
                                type="button"
                                onClick={() => setShowConfirm(!showConfirm)}
                                className="absolute right-4 text-gray-400 hover:text-gray-600"
                            >
                                <Eye className="w-4 h-4" />
                            </button>
                        </div>
                    </div>

                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.95 }}
                        disabled={loading || !isPasswordValid}
                        type="submit"
                        className={
                            "w-full h-14 rounded-full flex items-center justify-center bg-brand " +
                            "hover:bg-brand-hover disabled:bg-gray-300 disabled:opacity-50 text-white " +
                            "text-lg font-medium shadow-lg shadow-gray-200 transition-all"
                        }
                    >
                        {loading ? "Création..." : "Créer un compte"}
                    </motion.button>

                    <div className="flex flex-col items-center space-y-4 pt-4">
                        <span className="text-sm text-gray-400">Déjà membre ?</span>
                        <Link to="/login" className="w-full">
                            <motion.button
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.95 }}
                                type="button"
                                className={
                                    "w-full h-14 rounded-full flex items-center justify-center border " +
                                    "border-gray-300 text-gray-500 hover:bg-gray-50 bg-white"
                                }
                            >
                                Se Connecter
                            </motion.button>
                        </Link>
                    </div>
                </motion.form>
            </motion.div>
        </div>
    );
}