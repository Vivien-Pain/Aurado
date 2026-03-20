import { useState } from 'react';
import { Input } from '../components/ui/input';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, Loader2 } from 'lucide-react';
import * as React from "react";
import { API_URL } from '../../lib/api';
import { useAuth } from '../../lib/useAuth';
import { motion } from 'motion/react';

export default function LoginPage() {
    const navigate = useNavigate();
    const { login } = useAuth();
    const [formData, setFormData] = useState({ email: '', password: '' });
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setLoading(true);

        try {
            const response = await fetch(`${API_URL}/login_check`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    username: formData.email,
                    password: formData.password
                })
            });

            const data = await response.json();

            if (!response.ok) {
                // On récupère le message spécifique du UserChecker (ex: "Votre compte a été suspendu...")
                // Sinon on affiche le message par défaut
                throw new Error(data.message || "Email ou mot de passe incorrect.");
            }

            if (data.token) {
                // Utilisation du hook useAuth pour sauvegarder le token
                login(data.token);

                try {
                    const meResponse = await fetch(`${API_URL}/me`, {
                        method: 'GET',
                        headers: {
                            'Authorization': `Bearer ${data.token}`,
                            'Content-Type': 'application/json'
                        }
                    });

                    if (meResponse.ok) {
                        const userData = await meResponse.json();
                        localStorage.setItem('userId', userData.id);
                    }
                } catch (meError) {
                    console.error("Erreur lors de la récupération des infos utilisateur", meError);
                }
                navigate('/');
            }
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-white p-6 font-sans">
            <motion.h1
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="text-5xl tracking-[0.2em] font-serif mb-20 mt-10 text-gray-800 uppercase"
            >
                Aurado
            </motion.h1>
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.1 }}
                className="w-full max-w-[350px] space-y-8"
            >
                <h2 className="text-2xl font-semibold text-gray-800 mb-6">Connexion</h2>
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
                    <div className="relative group">
                        <label className="absolute -top-2.5 left-4 bg-white px-2 text-xs text-gray-400 z-10">Email</label>
                        <div className="relative flex items-center">
                            <Mail className="absolute left-4 w-4 h-4 text-gray-400" />
                            <Input
                                required
                                type="email"
                                placeholder="youremail@mail.com"
                                className="pl-11 h-12 rounded-2xl border-gray-200 focus:border-brand focus:ring-0 placeholder:text-gray-300 shadow-none"
                                value={formData.email}
                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            />
                        </div>
                    </div>
                    <div className="relative group">
                        <label className="absolute -top-2.5 left-4 bg-white px-2 text-xs text-gray-400 z-10">Mot de passe</label>
                        <div className="relative flex items-center">
                            <Lock className="absolute left-4 w-4 h-4 text-gray-400" />
                            <Input
                                required
                                type={showPassword ? "text" : "password"}
                                placeholder="••••••••"
                                className="px-11 h-12 rounded-2xl border-gray-200 focus:border-brand focus:ring-0 placeholder:text-gray-300 shadow-none"
                                value={formData.password}
                                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-4 text-gray-400 hover:text-gray-600"
                            >
                                <Eye className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.95 }}
                        disabled={loading}
                        type="submit"
                        className="w-full h-14 rounded-full flex items-center justify-center gap-2 bg-brand hover:bg-brand-hover text-white text-lg font-medium shadow-lg shadow-gray-200 transition-all"
                    >
                        {loading ? (
                            <><Loader2 className="w-5 h-5 animate-spin" /> Connexion...</>
                        ) : (
                            "Connexion"
                        )}
                    </motion.button>
                    <div className="text-center text-sm text-gray-500">
                        Tu n’as pas de compte ?{' '}
                        <Link to="/register" className="text-brand font-medium hover:underline">S'inscrire</Link>
                    </div>
                </motion.form>
            </motion.div>
        </div>
    );
}