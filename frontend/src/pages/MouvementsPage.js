import { useState, useEffect, useCallback } from "react";
import { useApi } from "@/App";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription
} from "@/components/ui/dialog";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from "@/components/ui/table";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { ArrowLeftRight, Clock, MoreHorizontal, LogOut, RefreshCw, ChevronRight } from "lucide-react";

const STATUS_LABELS = { entree: "Entrée", stocke: "Stocké", en_traitement: "En traitement", valide: "Validé", sorti: "Sorti" };
const STATUS_COLORS = {
  entree: "text-blue-400 bg-blue-500/10 border-blue-500/20",
  stocke: "text-cyan-500 bg-cyan-500/10 border-cyan-500/20",
  en_traitement: "text-amber-500 bg-amber-500/10 border-amber-500/20",
  valide: "text-emerald-500 bg-emerald-500/10 border-emerald-500/20",
  sorti: "text-zinc-400 bg-zinc-500/10 border-zinc-500/20",
};
const MOTIF_LABELS = { saisie: "Saisie", immatriculation: "Immatriculation", controle_technique: "Contrôle Technique", fourriere: "Fourrière" };
const STATUS_FLOW = { entree: "stocke", stocke: "en_traitement", en_traitement: "valide" };

export default function MouvementsPage() {
  const api = useApi();
  const [mouvements, setMouvements] = useState([]);
  const [filterStatut, setFilterStatut] = useState("");
  const [filterMotif, setFilterMotif] = useState("");
  const [loading, setLoading] = useState(true);
  const [sortieDialog, setSortieDialog] = useState(null);

  const fetchMouvements = useCallback(async () => {
    try {
      const params = {};
      if (filterStatut) params.statut = filterStatut;
      if (filterMotif) params.motif = filterMotif;
      const res = await api.get("/mouvements", { params });
      setMouvements(res.data);
    } catch { toast.error("Erreur de chargement"); }
    finally { setLoading(false); }
  }, [filterStatut, filterMotif]); // eslint-disable-line

  useEffect(() => { fetchMouvements(); }, [fetchMouvements]);

  const advanceStatus = async (mouvement) => {
    const nextStatus = STATUS_FLOW[mouvement.statut];
    if (!nextStatus) return;
    try {
      await api.put(`/mouvements/${mouvement.id}`, { statut: nextStatus });
      toast.success(`Statut mis à jour: ${STATUS_LABELS[nextStatus]}`);
      fetchMouvements();
    } catch (err) { toast.error(err.response?.data?.detail || "Erreur"); }
  };

  const handleSortie = async (mouvementId) => {
    try {
      await api.post(`/mouvements/${mouvementId}/sortie`, { notes: "" });
      toast.success("Sortie enregistrée avec succès");
      setSortieDialog(null);
      fetchMouvements();
    } catch (err) { toast.error(err.response?.data?.detail || "Erreur"); }
  };

  return (
    <div data-testid="mouvements-page" className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading font-bold text-white text-2xl tracking-tight">Mouvements</h1>
          <p className="text-sm text-zinc-500 mt-1">Suivi des entrées et sorties du parc</p>
        </div>
        <Button onClick={fetchMouvements} variant="ghost" className="text-zinc-400 gap-2" data-testid="refresh-mouvements">
          <RefreshCw className="w-4 h-4" /> Actualiser
        </Button>
      </div>

      {/* Filters */}
      <div className="flex gap-3" data-testid="mouvement-filters">
        <Select value={filterStatut} onValueChange={v => setFilterStatut(v === "all" ? "" : v)}>
          <SelectTrigger className="w-48 bg-zinc-950/50 border-zinc-800 text-zinc-300 h-10" data-testid="mouvement-filter-status"><SelectValue placeholder="Statut" /></SelectTrigger>
          <SelectContent className="bg-zinc-900 border-zinc-800">
            <SelectItem value="all">Tous les statuts</SelectItem>
            {Object.entries(STATUS_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterMotif} onValueChange={v => setFilterMotif(v === "all" ? "" : v)}>
          <SelectTrigger className="w-48 bg-zinc-950/50 border-zinc-800 text-zinc-300 h-10" data-testid="mouvement-filter-motif"><SelectValue placeholder="Motif" /></SelectTrigger>
          <SelectContent className="bg-zinc-900 border-zinc-800">
            <SelectItem value="all">Tous les motifs</SelectItem>
            {Object.entries(MOTIF_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="rounded-xl overflow-hidden" style={{ background: '#18181b', border: '1px solid rgba(255,255,255,0.05)' }}>
        <Table>
          <TableHeader>
            <TableRow className="border-zinc-800 hover:bg-transparent">
              <TableHead className="text-zinc-500 text-xs uppercase tracking-wider">QR Code</TableHead>
              <TableHead className="text-zinc-500 text-xs uppercase tracking-wider">Plaque</TableHead>
              <TableHead className="text-zinc-500 text-xs uppercase tracking-wider">Véhicule</TableHead>
              <TableHead className="text-zinc-500 text-xs uppercase tracking-wider">Motif</TableHead>
              <TableHead className="text-zinc-500 text-xs uppercase tracking-wider">Zone</TableHead>
              <TableHead className="text-zinc-500 text-xs uppercase tracking-wider">Entrée</TableHead>
              <TableHead className="text-zinc-500 text-xs uppercase tracking-wider">Sortie</TableHead>
              <TableHead className="text-zinc-500 text-xs uppercase tracking-wider">Statut</TableHead>
              <TableHead className="text-zinc-500 text-xs uppercase tracking-wider">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={9} className="text-center text-zinc-500 py-12">Chargement...</TableCell></TableRow>
            ) : mouvements.length === 0 ? (
              <TableRow><TableCell colSpan={9} className="text-center text-zinc-500 py-12"><ArrowLeftRight className="w-8 h-8 mx-auto mb-2 opacity-30" />Aucun mouvement</TableCell></TableRow>
            ) : mouvements.map(m => (
              <TableRow key={m.id} className="border-zinc-800/50 data-row">
                <TableCell><span className="qr-badge">{m.qr_code}</span></TableCell>
                <TableCell><span className="plate-badge">{m.vehicule_plaque}</span></TableCell>
                <TableCell className="text-zinc-300 text-sm">{m.vehicule_marque} {m.vehicule_modele}</TableCell>
                <TableCell className="text-zinc-400 text-sm">{MOTIF_LABELS[m.motif] || m.motif}</TableCell>
                <TableCell className="font-mono text-xs text-zinc-400">{m.zone ? `Zone ${m.zone}` : '-'}</TableCell>
                <TableCell className="font-mono text-xs text-zinc-500 flex items-center gap-1"><Clock className="w-3 h-3" />{new Date(m.date_entree).toLocaleDateString('fr-FR')}</TableCell>
                <TableCell className="font-mono text-xs text-zinc-500">{m.date_sortie ? new Date(m.date_sortie).toLocaleDateString('fr-FR') : '-'}</TableCell>
                <TableCell><Badge className={`text-xs border ${STATUS_COLORS[m.statut] || ''}`}>{STATUS_LABELS[m.statut] || m.statut}</Badge></TableCell>
                <TableCell>
                  {m.statut !== "sorti" && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-zinc-500 hover:text-white" data-testid={`mouvement-actions-${m.id}`}>
                          <MoreHorizontal className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="bg-zinc-900 border-zinc-800">
                        {STATUS_FLOW[m.statut] && (
                          <DropdownMenuItem onClick={() => advanceStatus(m)} className="gap-2 cursor-pointer text-zinc-300">
                            <ChevronRight className="w-4 h-4" /> Avancer: {STATUS_LABELS[STATUS_FLOW[m.statut]]}
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem onClick={() => setSortieDialog(m)} className="gap-2 cursor-pointer text-red-400 focus:text-red-300 focus:bg-red-500/10">
                          <LogOut className="w-4 h-4" /> Enregistrer Sortie
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <p className="text-xs text-zinc-600 font-mono">{mouvements.length} mouvement(s)</p>

      {/* Sortie Dialog */}
      <Dialog open={!!sortieDialog} onOpenChange={() => setSortieDialog(null)}>
        <DialogContent className="bg-zinc-900 border-zinc-800">
          <DialogHeader>
            <DialogTitle className="font-heading text-white">Confirmer la Sortie</DialogTitle>
            <DialogDescription className="text-zinc-500">Le véhicule {sortieDialog?.vehicule_plaque} sera marqué comme sorti.</DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-2">
            <p className="text-sm text-zinc-400">Véhicule: <span className="plate-badge">{sortieDialog?.vehicule_plaque}</span></p>
            <p className="text-sm text-zinc-400">Motif d'entrée: {MOTIF_LABELS[sortieDialog?.motif] || sortieDialog?.motif}</p>
            <p className="text-sm text-zinc-400">QR: <span className="qr-badge">{sortieDialog?.qr_code}</span></p>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setSortieDialog(null)} className="text-zinc-400" data-testid="sortie-cancel">Annuler</Button>
            <Button onClick={() => handleSortie(sortieDialog?.id)} className="bg-red-600 hover:bg-red-500 text-white" data-testid="sortie-confirm">Confirmer la Sortie</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
