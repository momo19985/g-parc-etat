import { useState, useEffect, useCallback } from "react";
import { useApi } from "@/App";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription
} from "@/components/ui/dialog";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from "@/components/ui/table";
import { Plus, Search, Car, Trash2, Edit2 } from "lucide-react";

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
};
const TYPE_LABELS = { prive: "Privé", etat: "État", saisi: "Saisi" };
const TYPE_COLORS = { prive: "text-zinc-300 bg-zinc-500/10 border-zinc-500/20", etat: "text-blue-300 bg-blue-500/10 border-blue-500/20", saisi: "text-red-300 bg-red-500/10 border-red-500/20" };

export default function VehiculesPage() {
  const api = useApi();
  const [vehicules, setVehicules] = useState([]);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("");
  const [filterStatut, setFilterStatut] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchVehicules = useCallback(async () => {
    try {
      const params = {};
      if (search) params.search = search;
      if (filterType) params.type_vehicule = filterType;
      if (filterStatut) params.statut = filterStatut;
      const res = await api.get("/vehicules", { params });
      setVehicules(res.data);
    } catch { toast.error("Erreur de chargement"); }
    finally { setLoading(false); }
  }, [search, filterType, filterStatut]); // eslint-disable-line

  useEffect(() => { fetchVehicules(); }, [fetchVehicules]);

  return (
    <div data-testid="vehicules-page" className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading font-bold text-white text-2xl tracking-tight">Véhicules</h1>
          <p className="text-sm text-zinc-500 mt-1">Gestion du registre des véhicules</p>
        </div>
        <Button onClick={() => setShowAdd(true)} className="bg-blue-600 hover:bg-blue-500 text-white gap-2" style={{ boxShadow: '0 0 15px rgba(59,130,246,0.3)' }} data-testid="add-vehicle-button">
          <Plus className="w-4 h-4" /> Ajouter
        </Button>
      </div>

      {/* Filters */}
      <div className="flex gap-3 items-end" data-testid="vehicle-filters">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
          <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher par plaque, VIN ou marque..." className="pl-10 bg-zinc-950/50 border-zinc-800 text-white h-10" data-testid="vehicle-search-input" />
        </div>
        <Select value={filterType} onValueChange={v => setFilterType(v === "all" ? "" : v)}>
          <SelectTrigger className="w-44 bg-zinc-950/50 border-zinc-800 text-zinc-300 h-10" data-testid="filter-type-select"><SelectValue placeholder="Type" /></SelectTrigger>
          <SelectContent className="bg-zinc-900 border-zinc-800">
            <SelectItem value="all">Tous les types</SelectItem>
            <SelectItem value="prive">Privé</SelectItem>
            <SelectItem value="etat">État</SelectItem>
            <SelectItem value="saisi">Saisi</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterStatut} onValueChange={v => setFilterStatut(v === "all" ? "" : v)}>
          <SelectTrigger className="w-44 bg-zinc-950/50 border-zinc-800 text-zinc-300 h-10" data-testid="filter-status-select"><SelectValue placeholder="Statut" /></SelectTrigger>
          <SelectContent className="bg-zinc-900 border-zinc-800">
            <SelectItem value="all">Tous les statuts</SelectItem>
            {Object.entries(STATUS_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="rounded-xl overflow-hidden" style={{ background: '#18181b', border: '1px solid rgba(255,255,255,0.05)' }}>
        <Table>
          <TableHeader>
            <TableRow className="border-zinc-800 hover:bg-transparent">
              <TableHead className="text-zinc-500 text-xs uppercase tracking-wider">Plaque</TableHead>
              <TableHead className="text-zinc-500 text-xs uppercase tracking-wider">VIN</TableHead>
              <TableHead className="text-zinc-500 text-xs uppercase tracking-wider">Marque / Modèle</TableHead>
              <TableHead className="text-zinc-500 text-xs uppercase tracking-wider">Couleur</TableHead>
              <TableHead className="text-zinc-500 text-xs uppercase tracking-wider">Type</TableHead>
              <TableHead className="text-zinc-500 text-xs uppercase tracking-wider">Statut</TableHead>
              <TableHead className="text-zinc-500 text-xs uppercase tracking-wider">Date</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={7} className="text-center text-zinc-500 py-12">Chargement...</TableCell></TableRow>
            ) : vehicules.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="text-center text-zinc-500 py-12"><Car className="w-8 h-8 mx-auto mb-2 opacity-30" />Aucun véhicule trouvé</TableCell></TableRow>
            ) : vehicules.map(v => (
              <TableRow key={v.id} className="border-zinc-800/50 data-row">
                <TableCell><span className="plate-badge">{v.plaque}</span></TableCell>
                <TableCell className="font-mono text-xs text-zinc-400">{v.vin}</TableCell>
                <TableCell className="text-zinc-300">{v.marque} {v.modele}</TableCell>
                <TableCell className="text-zinc-400">{v.couleur}</TableCell>
                <TableCell><Badge className={`text-xs border ${TYPE_COLORS[v.type_vehicule] || ''}`}>{TYPE_LABELS[v.type_vehicule] || v.type_vehicule}</Badge></TableCell>
                <TableCell><Badge className={`text-xs border ${STATUS_COLORS[v.statut] || ''}`}>{STATUS_LABELS[v.statut] || v.statut}</Badge></TableCell>
                <TableCell className="font-mono text-xs text-zinc-500">{new Date(v.date_creation).toLocaleDateString('fr-FR')}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <p className="text-xs text-zinc-600 font-mono">{vehicules.length} véhicule(s)</p>

      <AddVehicleDialog open={showAdd} onClose={() => setShowAdd(false)} onSuccess={() => { setShowAdd(false); fetchVehicules(); }} api={api} />
    </div>
  );
}

function AddVehicleDialog({ open, onClose, onSuccess, api }) {
  const [form, setForm] = useState({ vin: "", plaque: "", marque: "", modele: "", couleur: "", type_vehicule: "prive" });
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/vehicules", form);
      toast.success("Véhicule ajouté avec succès");
      setForm({ vin: "", plaque: "", marque: "", modele: "", couleur: "", type_vehicule: "prive" });
      onSuccess();
    } catch (err) { toast.error(err.response?.data?.detail || "Erreur"); }
    finally { setSaving(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-zinc-900 border-zinc-800 max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading text-white">Ajouter un Véhicule</DialogTitle>
          <DialogDescription className="text-zinc-500">Renseignez les informations du véhicule</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-zinc-400 text-xs uppercase tracking-wider mb-1.5 block">VIN (Châssis)</Label>
              <Input value={form.vin} onChange={e => set("vin", e.target.value)} className="bg-zinc-950/50 border-zinc-800 text-white" required data-testid="add-vehicle-vin" />
            </div>
            <div>
              <Label className="text-zinc-400 text-xs uppercase tracking-wider mb-1.5 block">Plaque</Label>
              <Input value={form.plaque} onChange={e => set("plaque", e.target.value)} className="bg-zinc-950/50 border-zinc-800 text-white" required data-testid="add-vehicle-plaque" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-zinc-400 text-xs uppercase tracking-wider mb-1.5 block">Marque</Label>
              <Input value={form.marque} onChange={e => set("marque", e.target.value)} className="bg-zinc-950/50 border-zinc-800 text-white" required data-testid="add-vehicle-marque" />
            </div>
            <div>
              <Label className="text-zinc-400 text-xs uppercase tracking-wider mb-1.5 block">Modèle</Label>
              <Input value={form.modele} onChange={e => set("modele", e.target.value)} className="bg-zinc-950/50 border-zinc-800 text-white" required data-testid="add-vehicle-modele" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-zinc-400 text-xs uppercase tracking-wider mb-1.5 block">Couleur</Label>
              <Input value={form.couleur} onChange={e => set("couleur", e.target.value)} className="bg-zinc-950/50 border-zinc-800 text-white" required data-testid="add-vehicle-couleur" />
            </div>
            <div>
              <Label className="text-zinc-400 text-xs uppercase tracking-wider mb-1.5 block">Type</Label>
              <Select value={form.type_vehicule} onValueChange={v => set("type_vehicule", v)}>
                <SelectTrigger className="bg-zinc-950/50 border-zinc-800 text-zinc-300" data-testid="add-vehicle-type"><SelectValue /></SelectTrigger>
                <SelectContent className="bg-zinc-900 border-zinc-800">
                  <SelectItem value="prive">Privé</SelectItem>
                  <SelectItem value="etat">État</SelectItem>
                  <SelectItem value="saisi">Saisi</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose} className="text-zinc-400" data-testid="add-vehicle-cancel">Annuler</Button>
            <Button type="submit" disabled={saving} className="bg-blue-600 hover:bg-blue-500 text-white" data-testid="add-vehicle-submit">{saving ? "Enregistrement..." : "Ajouter"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
