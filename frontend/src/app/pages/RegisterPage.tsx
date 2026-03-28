import { useState } from 'react';
import { Button } from '../components/ui/button';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Lock, Loader2 } from 'lucide-react';
import { registerUser } from '../../lib/api';
import { motion } from 'motion/react';
import { FormField } from '../components/auth/FormField';
import { PasswordStrengthBar, getPasswordStrength, PASSWORD_RULES } from '../components/auth/PasswordStrengthBar';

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
            await registerUser({
                email: formData.email,
                username: formData.username,
                password: formData.password
            });
            navigate('/login');
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : 'Erreur réseau ou inconnue.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="flex flex-col items-center justify-center min-h-screen bg-white p-6 font-sans">
            <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="w-full max-w-sm space-y-10" aria-labelledby="register-title">
                <h1 id="register-title" className="text-3xl font-bold text-gray-800 text-left">Créer un compte</h1>

                <motion.form onSubmit={handleSubmit} className="space-y-6" animate={error ? { x: [-10, 10, -10, 10, 0] } : {}} transition={{ duration: 0.4 }}>
                    {error && <div className="text-red-500 text-sm font-medium text-center bg-red-50 p-3 rounded-lg border border-red-100" role="alert">{error}</div>}

                    <FormField label="Nom d'utilisateur" icon={<User className="w-4 h-4" />} placeholder="@johndoe" value={formData.username} onChange={(username) => setFormData({ ...formData, username })} />
                    <FormField label="Email" icon={<Mail className="w-4 h-4" />} type="email" placeholder="exemple@mail.com" value={formData.email} onChange={(email) => setFormData({ ...formData, email })} />

                    <FormField label="Mot de passe" icon={<Lock className="w-4 h-4" />} type={showPass ? "text" : "password"} placeholder="••••••••" value={formData.password} onChange={(password) => setFormData({ ...formData, password })} showPassword={showPass} onTogglePassword={() => setShowPass(!showPass)}>
                        {formData.password && <PasswordStrengthBar score={strengthScore} />}
                    </FormField>

                    <FormField label="Confirmer Mot de passe" icon={<Lock className="w-4 h-4" />} type={showConfirm ? "text" : "password"} placeholder="••••••••" value={formData.confirmPassword} onChange={(confirmPassword) => setFormData({ ...formData, confirmPassword })} showPassword={showConfirm} onTogglePassword={() => setShowConfirm(!showConfirm)} />

                    <Button asChild size="lg" className="w-full h-14 rounded-full text-lg shadow-lg" disabled={loading || !isPasswordValid}>
                        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.95 }} type="submit">
                            {loading ? <><Loader2 className="w-5 h-5 animate-spin mr-2" aria-hidden="true" /> Création...</> : "Créer un compte"}
                        </motion.button>
                    </Button>

                    <nav className="text-center text-sm text-gray-400">
                        Déjà membre ? <Link to="/login" className="text-brand font-medium hover:underline">Se Connecter</Link>
                    </nav>
                </motion.form>
            </motion.section>
        </main>
    );
}