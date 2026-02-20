import { useState, useEffect, useCallback } from "react";
import { useApi } from "@/App";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from "@/components/ui/table";
import { Bell, AlertTriangle, CheckCircle, Clock } from "lucide-react";

export default function AlertesPage() {
  const api = useApi();
  const [alertes, setAlertes] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchAlertes = useCallback(async () => {
    try {
      const res = await api.get("/alertes");
      setAlertes(res.data);
    } catch { toast.error("Erreur de chargement"); }
    finally { setLoading(false); }
  }, []); // eslint-disable-line

  useEffect(() => { fetchAlertes(); }, [fetchAlertes]);

  const verifierAlertes = async () => {
    try {
      const res = await api.post("/alertes/verifier");
      toast.success(res.data.message);
      fetchAlertes();
    } catch (err) { toast.error("Erreur lors de la vérification"); }
  };

  const traiterAlerte = async (id) => {
    try {
      await api.put(`/alertes/${id}/traiter`);
      toast.success("Alerte traitée");
      fetchAlertes();
    } catch (err) { toast.error("Erreur"); }
  };

  const actives = alertes.filter(a => a.statut === "active");
  const traitees = alertes.filter(a => a.statut === "traitee");

  return (
    <div data-testid="alertes-page" className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading font-bold text-white text-2xl tracking-tight">Alertes</h1>
          <p className="text-sm text-zinc-500 mt-1">Surveillance des dépassements de délai</p>
        </div>
        <Button onClick={verifierAlertes} className="bg-amber-600 hover:bg-amber-500 text-white gap-2" data-testid="verify-alerts-button">
          <AlertTriangle className="w-4 h-4" /> Vérifier les alertes
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-xl p-5 flex items-center gap-4" style={{ background: actives.length > 0 ? 'rgba(239,68,68,0.05)' : '#18181b', border: `1px solid ${actives.length > 0 ? 'rgba(239,68,68,0.15)' : 'rgba(255,255,255,0.05)'}` }} data-testid="active-alerts-count">
          <div className="w-12 h-12 rounded-lg flex items-center justify-center" style={{ background: 'rgba(239,68,68,0.1)' }}>
            <Bell className="w-6 h-6 text-red-500" />
          </div>
          <div>
            <p className="font-heading font-bold text-2xl text-red-400">{actives.length}</p>
            <p className="text-xs text-zinc-500">Alertes actives</p>
          </div>
        </div>
        <div className="rounded-xl p-5 flex items-center gap-4" style={{ background: '#18181b', border: '1px solid rgba(255,255,255,0.05)' }} data-testid="treated-alerts-count">
          <div className="w-12 h-12 rounded-lg flex items-center justify-center" style={{ background: 'rgba(16,185,129,0.1)' }}>
            <CheckCircle className="w-6 h-6 text-emerald-500" />
          </div>
          <div>
            <p className="font-heading font-bold text-2xl text-emerald-400">{traitees.length}</p>
            <p className="text-xs text-zinc-500">Alertes traitées</p>
          </div>
        </div>
      </div>

      {/* Active Alerts */}
      {actives.length > 0 && (
        <div className="rounded-xl overflow-hidden" style={{ background: '#18181b', border: '1px solid rgba(239,68,68,0.1)' }}>
          <div className="px-5 py-3 flex items-center gap-2" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
            <AlertTriangle className="w-4 h-4 text-red-500" />
            <span className="text-sm font-medium text-red-400">Alertes Actives</span>
          </div>
          <Table>
            <TableHeader>
              <TableRow className="border-zinc-800 hover:bg-transparent">
                <TableHead className="text-zinc-500 text-xs uppercase tracking-wider">Plaque</TableHead>
                <TableHead className="text-zinc-500 text-xs uppercase tracking-wider">Type</TableHead>
                <TableHead className="text-zinc-500 text-xs uppercase tracking-wider">Message</TableHead>
                <TableHead className="text-zinc-500 text-xs uppercase tracking-wider">Date</TableHead>
                <TableHead className="text-zinc-500 text-xs uppercase tracking-wider">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {actives.map(a => (
                <TableRow key={a.id} className="border-zinc-800/50 data-row">
                  <TableCell><span className="plate-badge">{a.vehicule_plaque}</span></TableCell>
                  <TableCell><Badge className="text-xs border text-red-400 bg-red-500/10 border-red-500/20">Dépassement</Badge></TableCell>
                  <TableCell className="text-sm text-zinc-300 max-w-md">{a.message}</TableCell>
                  <TableCell className="font-mono text-xs text-zinc-500 flex items-center gap-1"><Clock className="w-3 h-3" />{new Date(a.date_creation).toLocaleDateString('fr-FR')}</TableCell>
                  <TableCell>
                    <Button onClick={() => traiterAlerte(a.id)} size="sm" className="bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-600/20 h-8 text-xs" data-testid={`treat-alert-${a.id}`}>
                      Traiter
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Treated Alerts */}
      {traitees.length > 0 && (
        <div className="rounded-xl overflow-hidden" style={{ background: '#18181b', border: '1px solid rgba(255,255,255,0.05)' }}>
          <div className="px-5 py-3" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
            <span className="text-sm font-medium text-zinc-400">Alertes Traitées</span>
          </div>
          <Table>
            <TableHeader>
              <TableRow className="border-zinc-800 hover:bg-transparent">
                <TableHead className="text-zinc-500 text-xs uppercase tracking-wider">Plaque</TableHead>
                <TableHead className="text-zinc-500 text-xs uppercase tracking-wider">Message</TableHead>
                <TableHead className="text-zinc-500 text-xs uppercase tracking-wider">Traité par</TableHead>
                <TableHead className="text-zinc-500 text-xs uppercase tracking-wider">Date traitement</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {traitees.map(a => (
                <TableRow key={a.id} className="border-zinc-800/50 data-row opacity-60">
                  <TableCell><span className="plate-badge">{a.vehicule_plaque}</span></TableCell>
                  <TableCell className="text-sm text-zinc-400 max-w-md">{a.message}</TableCell>
                  <TableCell className="text-sm text-zinc-400">{a.traite_par_nom || '-'}</TableCell>
                  <TableCell className="font-mono text-xs text-zinc-500">{a.date_traitement ? new Date(a.date_traitement).toLocaleDateString('fr-FR') : '-'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {alertes.length === 0 && !loading && (
        <div className="text-center py-16">
          <Bell className="w-12 h-12 text-zinc-700 mx-auto mb-3" />
          <p className="text-zinc-500">Aucune alerte</p>
        </div>
      )}
    </div>
  );
}
