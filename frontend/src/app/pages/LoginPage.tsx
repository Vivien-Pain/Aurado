import { useState } from 'react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Link, useNavigate } from 'react-router-dom';

export default function LoginPage() {
    const navigate = useNavigate();
    const [formData, setFormData] = useState({ email: '', password: '' });
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setLoading(true);

        try {

            const response = await fetch('http://localhost:8080/api/login_check', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                // On change 'email' en 'username' pour correspondre aux attentes du backend
                body: JSON.stringify({
                    username: formData.email,
                    password: formData.password
                })
            });


            const rawText = await response.text();

            let data;
            try {
                data = JSON.parse(rawText);
            } catch (parseError) {
                console.error("Erreur de parsing JSON. Le serveur a probablement renvoyé du HTML.");
                throw new Error("Le serveur a renvoyé une réponse invalide (non-JSON).");
            }

            if (!response.ok) {
                throw new Error(data.message || "Email ou mot de passe incorrect.");
            }

            if (data.token) {
                localStorage.setItem('token', data.token);
                navigate('/');
            } else {
                console.warn("La réponse est OK mais ne contient pas de token.");
                throw new Error("Erreur protocole : pas de token reçu.");
            }

        } catch (err: any) {
            console.error("Erreur capturée:", err.message);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex items-center justify-center min-h-full p-4">
            <Card className="w-full max-w-md border-none shadow-none">
                <CardHeader className="text-center">
                    <CardTitle className="text-2xl font-bold">Connexion</CardTitle>
                    <CardDescription>Entrez vos identifiants pour continuer</CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        {error && <div className="text-red-500 text-sm font-medium text-center">{error}</div>}

                        <div className="space-y-2">
                            <label className="text-sm font-medium">Email</label>
                            <Input
                                required
                                type="email"
                                placeholder="exemple@mail.com"
                                value={formData.email}
                                onChange={(e) => setFormData({...formData, email: e.target.value})}
                            />
                        </div>
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <label className="text-sm font-medium">Mot de passe</label>
                                {/* Correction : Retrait de la prop 'name' qui n'existe pas sur Link */}
                                <Link to="/forgot-password" title="Réinitialiser le mot de passe" className="text-xs text-primary hover:underline">
                                    Mot de passe oublié ?
                                </Link>
                            </div>
                            <Input
                                required
                                type="password"
                                placeholder="••••••••"
                                value={formData.password}
                                onChange={(e) => setFormData({...formData, password: e.target.value})}
                            />
                        </div>

                        <Button disabled={loading} type="submit" className="w-full mt-4">
                            {loading ? "Connexion..." : "Se connecter"}
                        </Button>

                        <div className="text-center mt-4 text-sm text-muted-foreground">
                            Pas encore de compte ?{' '}
                            <Link to="/register" className="text-primary hover:underline">S'inscrire</Link>
                        </div>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}