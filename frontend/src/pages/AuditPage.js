import { useState, useEffect, useCallback } from "react";
import { useApi, useAuth } from "@/App";
import { toast } from "sonner";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { History, Clock, ShieldAlert } from "lucide-react";

const ACTION_COLORS = {
  creation_vehicule: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
  modification_vehicule: "text-blue-400 bg-blue-500/10 border-blue-500/20",
  suppression_vehicule: "text-red-400 bg-red-500/10 border-red-500/20",
  entree_vehicule: "text-cyan-400 bg-cyan-500/10 border-cyan-500/20",
  sortie_vehicule: "text-amber-400 bg-amber-500/10 border-amber-500/20",
  modification_mouvement: "text-blue-400 bg-blue-500/10 border-blue-500/20",
  ajout_document: "text-violet-400 bg-violet-500/10 border-violet-500/20",
  document_valider: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
  document_refuser: "text-red-400 bg-red-500/10 border-red-500/20",
  traitement_alerte: "text-amber-400 bg-amber-500/10 border-amber-500/20",
};

const ENTITE_LABELS = {
  vehicule: "Véhicule", mouvement: "Mouvement", document: "Document",
  utilisateur: "Utilisateur", alerte: "Alerte"
};

export default function AuditPage() {
  const api = useApi();
  const { user } = useAuth();
  const [logs, setLogs] = useState([]);
  const [filterEntite, setFilterEntite] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchLogs = useCallback(async () => {
    try {
      const params = {};
      if (filterEntite) params.entite_type = filterEntite;
      const res = await api.get("/audit-logs", { params });
      setLogs(res.data);
    } catch (err) {
      if (err.response?.status === 403) {
        toast.error("Accès réservé aux administrateurs");
      }
    }
    finally { setLoading(false); }
  }, [filterEntite]); // eslint-disable-line

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  if (user?.role !== "admin") {
    return (
      <div className="flex flex-col items-center justify-center py-20" data-testid="audit-access-denied">
        <ShieldAlert className="w-16 h-16 text-zinc-700 mb-4" />
        <h2 className="font-heading font-bold text-white text-xl mb-2">Accès Restreint</h2>
        <p className="text-zinc-500 text-sm">Le journal d'audit est réservé aux administrateurs.</p>
      </div>
    );
  }

  return (
    <div data-testid="audit-page" className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading font-bold text-white text-2xl tracking-tight">Journal d'Audit</h1>
          <p className="text-sm text-zinc-500 mt-1">Historique complet de toutes les actions</p>
        </div>
        <p className="text-xs text-zinc-600 font-mono">{logs.length} entrée(s)</p>
      </div>

      {/* Filter */}
      <div className="flex gap-3" data-testid="audit-filters">
        <Select value={filterEntite} onValueChange={v => setFilterEntite(v === "all" ? "" : v)}>
          <SelectTrigger className="w-48 bg-zinc-950/50 border-zinc-800 text-zinc-300 h-10" data-testid="audit-filter-entity"><SelectValue placeholder="Type d'entité" /></SelectTrigger>
          <SelectContent className="bg-zinc-900 border-zinc-800">
            <SelectItem value="all">Toutes les entités</SelectItem>
            {Object.entries(ENTITE_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Logs Table */}
      <div className="rounded-xl overflow-hidden" style={{ background: '#18181b', border: '1px solid rgba(255,255,255,0.05)' }}>
        <Table>
          <TableHeader>
            <TableRow className="border-zinc-800 hover:bg-transparent">
              <TableHead className="text-zinc-500 text-xs uppercase tracking-wider">Date / Heure</TableHead>
              <TableHead className="text-zinc-500 text-xs uppercase tracking-wider">Agent</TableHead>
              <TableHead className="text-zinc-500 text-xs uppercase tracking-wider">Action</TableHead>
              <TableHead className="text-zinc-500 text-xs uppercase tracking-wider">Entité</TableHead>
              <TableHead className="text-zinc-500 text-xs uppercase tracking-wider">Détails</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={5} className="text-center text-zinc-500 py-12">Chargement...</TableCell></TableRow>
            ) : logs.length === 0 ? (
              <TableRow><TableCell colSpan={5} className="text-center text-zinc-500 py-12"><History className="w-8 h-8 mx-auto mb-2 opacity-30" />Aucune entrée dans le journal</TableCell></TableRow>
            ) : logs.map(log => (
              <TableRow key={log.id} className="border-zinc-800/50 data-row">
                <TableCell className="font-mono text-xs text-zinc-500 whitespace-nowrap">
                  <div className="flex items-center gap-1"><Clock className="w-3 h-3" />{new Date(log.timestamp).toLocaleString('fr-FR')}</div>
                </TableCell>
                <TableCell className="text-sm text-zinc-300">{log.agent_nom}</TableCell>
                <TableCell><Badge className={`text-xs border ${ACTION_COLORS[log.action] || 'text-zinc-400 bg-zinc-500/10 border-zinc-500/20'}`}>{log.action.replace(/_/g, ' ')}</Badge></TableCell>
                <TableCell><Badge className="text-xs border text-zinc-400 bg-zinc-500/10 border-zinc-500/20">{ENTITE_LABELS[log.entite_type] || log.entite_type}</Badge></TableCell>
                <TableCell className="text-xs text-zinc-500 max-w-xs truncate">{log.details}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
