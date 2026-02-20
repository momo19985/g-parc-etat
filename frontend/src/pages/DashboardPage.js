import { useState, useEffect } from "react";
import { useApi } from "@/App";
import { Badge } from "@/components/ui/badge";
import {
  Car, ArrowLeftRight, Bell, Warehouse, TrendingUp, AlertTriangle, Clock, ArrowUpRight
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { useNavigate } from "react-router-dom";

const STATUS_LABELS = {
  en_attente: "En attente", stocke: "Stocké", en_traitement: "En traitement",
  bon_pour_sortie: "Bon pour sortie", sorti: "Sorti"
};
const STATUS_COLORS = {
  en_attente: "text-amber-500 bg-amber-500/10 border-amber-500/20",
  stocke: "text-blue-500 bg-blue-500/10 border-blue-500/20",
  en_traitement: "text-cyan-500 bg-cyan-500/10 border-cyan-500/20",
  bon_pour_sortie: "text-emerald-500 bg-emerald-500/10 border-emerald-500/20",
  sorti: "text-zinc-400 bg-zinc-500/10 border-zinc-500/20",
  entree: "text-blue-400 bg-blue-500/10 border-blue-500/20",
  valide: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20"
};
const MOTIF_LABELS = { saisie: "Saisie", immatriculation: "Immatriculation", controle_technique: "Contrôle Tech.", fourriere: "Fourrière" };
const PIE_COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#71717a"];

export default function DashboardPage() {
  const api = useApi();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/dashboard/stats").then(r => { setStats(r.data); setLoading(false); }).catch(() => setLoading(false));
  }, []); // eslint-disable-line

  if (loading || !stats) {
    return <div className="text-zinc-500 font-mono text-sm p-8" data-testid="dashboard-loading">Chargement du tableau de bord...</div>;
  }

  const statusData = Object.entries(stats.status_counts).map(([k, v]) => ({ name: STATUS_LABELS[k] || k, value: v }));
  const motifData = Object.entries(stats.motif_counts).map(([k, v]) => ({ name: MOTIF_LABELS[k] || k, value: v }));

  return (
    <div data-testid="dashboard-page" className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading font-bold text-white text-2xl tracking-tight">Tableau de Bord</h1>
          <p className="text-sm text-zinc-500 mt-1">Vue d'ensemble du parc national</p>
        </div>
        <div className="font-mono text-xs text-zinc-600">{new Date().toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-4 gap-4 animate-stagger" data-testid="stats-cards">
        <StatCard icon={Warehouse} label="Taux d'occupation" value={`${stats.taux_occupation}%`} sub={`${stats.vehicules_stockes} / ${stats.capacite_max} places`} color="blue" testId="stat-occupation" />
        <StatCard icon={Car} label="Véhicules totaux" value={stats.total_vehicules} sub={`${stats.vehicules_stockes} actuellement dans le parc`} color="emerald" testId="stat-vehicules" />
        <StatCard icon={ArrowLeftRight} label="Mouvements actifs" value={stats.mouvements_actifs} sub={`${stats.total_mouvements} mouvements au total`} color="cyan" testId="stat-mouvements" />
        <StatCard icon={Bell} label="Alertes actives" value={stats.alertes_actives} sub="Véhicules en dépassement" color={stats.alertes_actives > 0 ? "red" : "emerald"} testId="stat-alertes" />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-2 gap-4">
        {/* Status Distribution */}
        <div className="rounded-xl p-5" style={{ background: '#18181b', border: '1px solid rgba(255,255,255,0.05)' }} data-testid="chart-statuts">
          <h3 className="font-heading font-bold text-white text-sm mb-4">Répartition par Statut</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={statusData}>
              <XAxis dataKey="name" tick={{ fill: '#71717a', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#71717a', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: '#27272a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#fff', fontSize: 12 }} />
              <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Motif Distribution */}
        <div className="rounded-xl p-5" style={{ background: '#18181b', border: '1px solid rgba(255,255,255,0.05)' }} data-testid="chart-motifs">
          <h3 className="font-heading font-bold text-white text-sm mb-4">Répartition par Motif</h3>
          <div className="flex items-center gap-6">
            <ResponsiveContainer width="50%" height={220}>
              <PieChart>
                <Pie data={motifData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={85} innerRadius={45} paddingAngle={3} strokeWidth={0}>
                  {motifData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ background: '#27272a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#fff', fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-2.5 flex-1">
              {motifData.map((item, i) => (
                <div key={item.name} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ background: PIE_COLORS[i] }} />
                    <span className="text-zinc-400">{item.name}</span>
                  </div>
                  <span className="font-mono text-white">{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Movements */}
      <div className="rounded-xl p-5" style={{ background: '#18181b', border: '1px solid rgba(255,255,255,0.05)' }} data-testid="recent-movements">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-heading font-bold text-white text-sm">Mouvements Récents</h3>
          <button onClick={() => navigate('/mouvements')} className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1" data-testid="view-all-movements">
            Voir tout <ArrowUpRight className="w-3 h-3" />
          </button>
        </div>
        <div className="space-y-0">
          <div className="grid grid-cols-6 text-xs text-zinc-500 font-medium uppercase tracking-wider pb-3" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
            <span>Plaque</span><span>Véhicule</span><span>Motif</span><span>Zone</span><span>Date Entrée</span><span>Statut</span>
          </div>
          {stats.recent_mouvements.slice(0, 6).map((m) => (
            <div key={m.id} className="grid grid-cols-6 py-3 text-sm data-row items-center" style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
              <span className="plate-badge w-fit">{m.vehicule_plaque}</span>
              <span className="text-zinc-300">{m.vehicule_marque} {m.vehicule_modele}</span>
              <span className="text-zinc-400">{MOTIF_LABELS[m.motif] || m.motif}</span>
              <span className="text-zinc-400 font-mono text-xs">Zone {m.zone}</span>
              <span className="text-zinc-500 font-mono text-xs flex items-center gap-1"><Clock className="w-3 h-3" />{new Date(m.date_entree).toLocaleDateString('fr-FR')}</span>
              <Badge className={`w-fit text-xs border ${STATUS_COLORS[m.statut] || 'text-zinc-400'}`}>{STATUS_LABELS[m.statut] || m.statut}</Badge>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, sub, color, testId }) {
  const colorMap = {
    blue: { bg: 'rgba(59,130,246,0.1)', text: 'text-blue-400', icon: 'text-blue-500' },
    emerald: { bg: 'rgba(16,185,129,0.1)', text: 'text-emerald-400', icon: 'text-emerald-500' },
    cyan: { bg: 'rgba(6,182,212,0.1)', text: 'text-cyan-400', icon: 'text-cyan-500' },
    red: { bg: 'rgba(239,68,68,0.1)', text: 'text-red-400', icon: 'text-red-500' },
    amber: { bg: 'rgba(245,158,11,0.1)', text: 'text-amber-400', icon: 'text-amber-500' },
  };
  const c = colorMap[color] || colorMap.blue;
  return (
    <div className="stat-card rounded-xl p-5" style={{ background: '#18181b', border: '1px solid rgba(255,255,255,0.05)' }} data-testid={testId}>
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs text-zinc-500 uppercase tracking-wider font-medium">{label}</span>
        <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: c.bg }}>
          <Icon className={`w-4 h-4 ${c.icon}`} />
        </div>
      </div>
      <div className={`font-heading font-bold text-3xl ${c.text}`}>{value}</div>
      <p className="text-xs text-zinc-600 mt-1">{sub}</p>
    </div>
  );
}
