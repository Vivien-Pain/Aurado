import { useState } from 'react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Lock, Eye } from 'lucide-react';

export default function RegisterPage() {
    const navigate = useNavigate();
    const [formData, setFormData] = useState({ email: '', username: '', password: '', confirmPassword: '' });
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [showPass, setShowPass] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);

    // US 1.1 : Vérification de la force du mot de passe en temps réel
    const passwordRules = [
        { regex: /.{8,}/, text: "Au moins 8 caractères" },
        { regex: /[A-Z]/, text: "Une majuscule" },
        { regex: /[a-z]/, text: "Une minuscule" },
        { regex: /[0-9]/, text: "Un chiffre" },
        { regex: /[@$!%*?&_#-]/, text: "Un caractère spécial (@$!%*?&_#-)" }
    ];

    const getPasswordStrength = (pass: string) => {
        return passwordRules.filter(rule => rule.regex.test(pass)).length;
    };

    const strengthScore = getPasswordStrength(formData.password);
    const isPasswordValid = strengthScore === passwordRules.length;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        if (formData.password !== formData.confirmPassword) {
            return setError("Les mots de passe ne correspondent pas.");
        }

        if (!isPasswordValid) {
            return setError("Le mot de passe est trop faible. Veuillez respecter tous les critères.");
        }

        setLoading(true);
        try {
            const response = await fetch('https://mmi.unilim.fr/~pain11/SAE401/SAE401_CycleA/backend/public/index.php/api/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email: formData.email,
                    username: formData.username,
                    password: formData.password
                })
            });

            const data = await response.json();
            if (!response.ok) throw new Error(data.errors?.[0] || data.message || "Erreur lors de l'inscription.");

            navigate('/login');
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-white p-6 font-sans">
            <div className="w-full max-w-[350px] space-y-10">

                <h1 className="text-3xl font-bold text-gray-800 text-left">Créer un compte</h1>

                <form onSubmit={handleSubmit} className="space-y-6">
                    {error && <div className="text-red-500 text-sm font-medium text-center bg-red-50 p-3 rounded-lg border border-red-100">{error}</div>}

                    {/* Nom Prénom */}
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
                                className="pl-11 h-12 rounded-2xl border-gray-200 focus:border-[#82a098] focus:ring-0 placeholder:text-gray-300 shadow-none"
                                value={formData.username}
                                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                            />
                        </div>
                    </div>

                    {/* Email */}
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
                                className="pl-11 h-12 rounded-2xl border-gray-200 focus:border-[#82a098] focus:ring-0 placeholder:text-gray-300 shadow-none"
                                value={formData.email}
                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            />
                        </div>
                    </div>

                    {/* Mot de passe */}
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
                                className="px-11 h-12 rounded-2xl border-gray-200 focus:border-[#82a098] focus:ring-0 placeholder:text-gray-300 shadow-none"
                                value={formData.password}
                                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                            />
                            <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-4 text-gray-400 hover:text-gray-600">
                                <Eye className="w-4 h-4" />
                            </button>
                        </div>

                        {/* Indicateur de force du mot de passe en temps réel */}
                        {formData.password && (
                            <div className="mt-3 px-2">
                                <div className="flex gap-1 h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
                                    {[1, 2, 3, 4, 5].map((level) => (
                                        <div key={level} className={`h-full flex-1 transition-all duration-300 ${strengthScore >= level ? (strengthScore === 5 ? 'bg-emerald-500' : strengthScore >= 3 ? 'bg-yellow-400' : 'bg-red-400') : 'bg-transparent'}`} />
                                    ))}
                                </div>
                                <ul className="mt-2 space-y-1">
                                    {passwordRules.map((rule, index) => (
                                        <li key={index} className={`text-[10px] flex items-center gap-1 ${rule.regex.test(formData.password) ? 'text-emerald-600' : 'text-gray-400'}`}>
                                            <span className="text-xs">{rule.regex.test(formData.password) ? '✓' : '•'}</span> {rule.text}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>

                    {/* Confirmer le mot de passe */}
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
                                className="px-11 h-12 rounded-2xl border-gray-200 focus:border-[#82a098] focus:ring-0 placeholder:text-gray-300 shadow-none"
                                value={formData.confirmPassword}
                                onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                            />
                            <button type="button" onClick={() => setShowConfirm(!showConfirm)} className="absolute right-4 text-gray-400 hover:text-gray-600">
                                <Eye className="w-4 h-4" />
                            </button>
                        </div>
                    </div>

                    {/* Bouton Principal */}
                    <Button
                        disabled={loading || !isPasswordValid}
                        type="submit"
                        className="w-full h-14 rounded-full bg-[#82a098] hover:bg-[#6f8b83] disabled:bg-gray-300 disabled:opacity-50 text-white text-lg font-medium shadow-lg shadow-gray-200 transition-all"
                    >
                        {loading ? "Création..." : "Créer un compte"}
                    </Button>

                    <div className="flex flex-col items-center space-y-4 pt-4">
                        <span className="text-sm text-gray-400">Déjà membre ?</span>

                        <Link to="/login" className="w-full">
                            <Button
                                type="button"
                                variant="outline"
                                className="w-full h-14 rounded-full border-gray-300 text-gray-500 hover:bg-gray-50 bg-white"
                            >
                                Se Connecter
                            </Button>
                        </Link>
                    </div>
                </form>
            </div>
        </div>
    );
}