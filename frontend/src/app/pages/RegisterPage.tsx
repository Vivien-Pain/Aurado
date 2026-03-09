import { useState } from 'react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Link, useNavigate } from 'react-router-dom';

export default function RegisterPage() {
    const navigate = useNavigate();
    const [formData, setFormData] = useState({ email: '', username: '', password: '', confirmPassword: '' });
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    // Fonction d'évaluation de la force du mot de passe
    const getPasswordStrength = (password: string) => {
        let score = 0;
        if (password.length >= 8) score++;
        if (/[A-Z]/.test(password)) score++;
        if (/[0-9]/.test(password)) score++;
        if (/[^A-Za-z0-9]/.test(password)) score++;
        return score; // De 0 à 4
    };

    const strength = getPasswordStrength(formData.password);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        if (formData.password !== formData.confirmPassword) {
            return setError("Les mots de passe ne correspondent pas.");
        }
        if (strength < 4) {
            return setError("Le mot de passe est trop faible.");
        }

        setLoading(true);
        try {

            const response = await fetch('http://localhost:8080/api/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email: formData.email,
                    username: formData.username,
                    password: formData.password
                })
            });



            const rawText = await response.text();


            let data;
            try {
                data = JSON.parse(rawText);
            } catch (parseError) {
                console.error("❌ ERREUR : Le serveur n'a pas renvoyé du JSON valide ! Il a renvoyé :", rawText);
                throw new Error("Le serveur a planté et a renvoyé une page d'erreur. Regarde la console.");
            }

            if (!response.ok) {
                throw new Error(data.errors?.[0] || data.message || "Erreur lors de l'inscription.");
            }

            alert("Inscription réussie !");
            navigate('/login');

        } catch (err: any) {
            console.error("Erreur attrapée dans le catch :", err.message);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex items-center justify-center min-h-full p-4">
            <Card className="w-full max-w-md border-none shadow-none">
                <CardHeader className="text-center">
                    <CardTitle className="text-2xl font-bold">Inscription</CardTitle>
                    <CardDescription>Créez votre compte pour rejoindre le réseau</CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        {error && <div className="text-red-500 text-sm font-medium">{error}</div>}

                        <div className="space-y-2">
                            <label className="text-sm font-medium">Nom d'utilisateur</label>
                            <Input required type="text" placeholder="johndoe" value={formData.username} onChange={(e) => setFormData({...formData, username: e.target.value})} />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Email</label>
                            <Input required type="email" placeholder="exemple@mail.com" value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Mot de passe</label>
                            <Input required type="password" placeholder="••••••••" value={formData.password} onChange={(e) => setFormData({...formData, password: e.target.value})} />

                            {/* Jauge de sécurité */}
                            {formData.password && (
                                <div className="flex gap-1 mt-2">
                                    {[1, 2, 3, 4].map((level) => (
                                        <div key={level} className={`h-1.5 w-full rounded-full ${strength >= level ? (strength === 4 ? 'bg-green-500' : strength >= 2 ? 'bg-yellow-500' : 'bg-red-500') : 'bg-gray-200'}`} />
                                    ))}
                                </div>
                            )}
                            <p className="text-xs text-muted-foreground mt-1">8 caractères min, 1 majuscule, 1 chiffre, 1 caractère spécial.</p>
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Confirmer le mot de passe</label>
                            <Input required type="password" placeholder="••••••••" value={formData.confirmPassword} onChange={(e) => setFormData({...formData, confirmPassword: e.target.value})} />
                        </div>

                        <Button disabled={loading} type="submit" className="w-full mt-4">
                            {loading ? "Chargement..." : "S'inscrire"}
                        </Button>

                        <div className="text-center mt-4 text-sm text-muted-foreground">
                            Déjà un compte ?{' '}
                            <Link to="/login" className="text-primary hover:underline">Se connecter</Link>
                        </div>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}