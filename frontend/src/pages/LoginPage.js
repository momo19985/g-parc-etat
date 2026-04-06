import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth, API } from "@/App";
import axios from "axios";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Shield, LogIn, Eye, EyeOff } from "lucide-react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  const { login, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) navigate("/");
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await axios.post(`${API}/auth/login`, { email, password });
      login(res.data.token, res.data.user);
      toast.success(`Bienvenue, ${res.data.user.nom}`);
      navigate("/");
    } catch (err) {
      toast.error(err.response?.data?.detail || "Erreur de connexion");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-bg min-h-screen flex items-center justify-center p-4" data-testid="login-page">
      <div
        className="w-full max-w-md animate-fade-in-up"
        style={{ animationDelay: '0.1s' }}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 mb-10">
          <div className="w-12 h-12 rounded-xl bg-blue-600 flex items-center justify-center glow-blue">
            <Shield className="w-7 h-7 text-white" />
          </div>
          <div>
            <h1 className="font-heading font-bold text-white text-2xl tracking-tight">G-PARC ÉTAT</h1>
            <p className="text-xs text-zinc-500 font-mono tracking-widest uppercase">Système de Gestion du Parc National</p>
          </div>
        </div>

        {/* Form */}
        <div
          className="rounded-xl p-6"
          style={{ background: '#18181b', border: '1px solid rgba(255,255,255,0.06)' }}
        >
          <h2 className="font-heading font-bold text-white text-lg mb-1">Connexion</h2>
          <p className="text-sm text-zinc-500 mb-6">Accédez à votre espace de gestion</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label className="text-zinc-400 text-xs uppercase tracking-wider mb-2 block">Email</Label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="agent@gparc.gov"
                className="bg-zinc-950/50 border-zinc-800 focus:border-blue-500 text-white h-11"
                required
                data-testid="login-email-input"
              />
            </div>
            <div>
              <Label className="text-zinc-400 text-xs uppercase tracking-wider mb-2 block">Mot de passe</Label>
              <div className="relative">
                <Input
                  type={showPwd ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Votre mot de passe"
                  className="bg-zinc-950/50 border-zinc-800 focus:border-blue-500 text-white h-11 pr-10"
                  required
                  data-testid="login-password-input"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd(!showPwd)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                  data-testid="toggle-password-visibility"
                >
                  {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full h-11 bg-blue-600 hover:bg-blue-500 text-white font-medium mt-2"
              style={{ boxShadow: '0 0 15px rgba(59,130,246,0.4)' }}
              data-testid="login-submit-button"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Connexion...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <LogIn className="w-4 h-4" />
                  Se connecter
                </span>
              )}
            </Button>
          </form>

          {/* Demo credentials */}
          <div className="mt-6 pt-4" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
            <p className="text-[11px] text-zinc-600 font-mono mb-2">COMPTES DE DÉMONSTRATION</p>
            <div className="space-y-1.5">
              {[
                { email: "admin@gparc.gov", pwd: "admin123", role: "Admin" },
                { email: "diallo@gparc.gov", pwd: "inspect123", role: "Inspecteur" },
                { email: "traore@gparc.gov", pwd: "agent123", role: "Agent" },
              ].map((cred) => (
                <button
                  key={cred.email}
                  onClick={() => { setEmail(cred.email); setPassword(cred.pwd); }}
                  className="w-full text-left px-3 py-2 rounded-md text-xs font-mono text-zinc-500 hover:bg-white/5 hover:text-zinc-300 transition-colors flex justify-between"
                  data-testid={`demo-cred-${cred.role.toLowerCase()}`}
                >
                  <span>{cred.email}</span>
                  <span className="text-zinc-600">{cred.role}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
