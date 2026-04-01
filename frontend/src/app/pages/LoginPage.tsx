// app/pages/LoginPage.tsx
import { useState, type FormEvent } from 'react';
import { Button } from '../components/ui/button';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, Loader2 } from 'lucide-react';
import { API_URL } from '../../lib/api';
import { useAuth } from '../../lib/AuthContext';
import { motion } from 'motion/react';
import { FormField } from '../components/auth/FormField';

export default function LoginPage() {
    const navigate = useNavigate();
    const { login } = useAuth();

    const [formData, setFormData] = useState({ email: '', password: '' });
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError(null);
        setLoading(true);

        try {
            const response = await fetch(`${API_URL}/login_check`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username: formData.email, password: formData.password })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Email ou mot de passe incorrect.");
            }

            if (data.token) {
                let currentUserId = "";
                let currentUserName = "";
                let currentIsReadOnly = false;

                const meResponse = await fetch(`${API_URL}/me`, {
                    method: 'GET',
                    headers: { 'Authorization': `Bearer ${data.token}`, 'Content-Type': 'application/json' }
                });

                if (meResponse.ok) {
                    const userData = await meResponse.json();
                    currentUserId = userData.id;
                    currentUserName = userData.displayName || userData.email?.split('@')[0] || 'Utilisateur';
                    currentIsReadOnly = userData.isReadOnly === true;
                }

                login(data.token, currentUserId, currentUserName, currentIsReadOnly);
                navigate('/');
            }
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : "Erreur de connexion");
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="flex flex-col items-center justify-center min-h-screen bg-white p-6 font-sans">
            <motion.h1 initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="text-5xl tracking-widest font-serif mb-20 mt-10 text-gray-800 uppercase">
                Aurado
            </motion.h1>

            <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1 }} className="w-full max-w-sm space-y-8" aria-labelledby="login-title">
                <h2 id="login-title" className="text-2xl font-semibold text-gray-800 mb-6">Connexion</h2>

                <motion.form onSubmit={handleSubmit} className="space-y-6" animate={error ? { x: [-10, 10, -10, 10, 0] } : {}} transition={{ duration: 0.4 }}>
                    {error && <div className="text-red-500 text-sm font-medium text-center bg-red-50 p-3 rounded-lg border border-red-100" role="alert">{error}</div>}

                    <FormField label="Email" icon={<Mail className="w-4 h-4" />} type="email" placeholder="youremail@mail.com" value={formData.email} onChange={(email) => setFormData({ ...formData, email })} />

                    <FormField label="Mot de passe" icon={<Lock className="w-4 h-4" />} type={showPassword ? "text" : "password"} placeholder="••••••••" value={formData.password} onChange={(password) => setFormData({ ...formData, password })} showPassword={showPassword} onTogglePassword={() => setShowPassword(!showPassword)} />

                    <Button asChild size="lg" className="w-full h-14 rounded-full text-lg shadow-lg">
                        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.95 }} disabled={loading} type="submit">
                            {loading ? <><Loader2 className="w-5 h-5 animate-spin mr-2" aria-hidden="true" /> Connexion...</> : "Connexion"}
                        </motion.button>
                    </Button>

                    <nav className="text-center text-sm text-gray-500">
                        Tu n’as pas de compte ? <Link to="/register" className="text-brand font-medium hover:underline">S'inscrire</Link>
                    </nav>
                </motion.form>
            </motion.section>
        </main>
    );
}