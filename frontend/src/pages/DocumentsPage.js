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
import { FileText, Plus, CheckCircle, XCircle, Clock } from "lucide-react";

const TYPE_LABELS = { pv_saisie: "PV de Saisie", quittance: "Quittance", certificat_conformite: "Certificat de Conformité", autre: "Autre" };
const STATUT_LABELS = { en_attente: "En attente", valide: "Validé", refuse: "Refusé" };
const STATUT_COLORS = {
  en_attente: "text-amber-500 bg-amber-500/10 border-amber-500/20",
  valide: "text-emerald-500 bg-emerald-500/10 border-emerald-500/20",
  refuse: "text-red-500 bg-red-500/10 border-red-500/20",
};

export default function DocumentsPage() {
  const api = useApi();
  const [documents, setDocuments] = useState([]);
  const [mouvements, setMouvements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);

  const fetchDocuments = useCallback(async () => {
    try {
      const [docsRes, mouvRes] = await Promise.all([api.get("/documents"), api.get("/mouvements")]);
      setDocuments(docsRes.data);
      setMouvements(mouvRes.data);
    } catch { toast.error("Erreur de chargement"); }
    finally { setLoading(false); }
  }, []); // eslint-disable-line

  useEffect(() => { fetchDocuments(); }, [fetchDocuments]);

  const validerDocument = async (docId, action) => {
    try {
      await api.put(`/documents/${docId}/valider?action=${action}`);
      toast.success(`Document ${action === 'valider' ? 'validé' : 'refusé'}`);
      fetchDocuments();
    } catch (err) { toast.error(err.response?.data?.detail || "Erreur"); }
  };

  const getMouvementPlaque = (mouvId) => {
    const m = mouvements.find(m => m.id === mouvId);
    return m?.vehicule_plaque || '-';
  };

  return (
    <div data-testid="documents-page" className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading font-bold text-white text-2xl tracking-tight">Documents</h1>
          <p className="text-sm text-zinc-500 mt-1">Gestion des pièces justificatives</p>
        </div>
        <Button onClick={() => setShowAdd(true)} className="bg-blue-600 hover:bg-blue-500 text-white gap-2" data-testid="add-document-button">
          <Plus className="w-4 h-4" /> Ajouter un document
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-xl p-4 flex items-center gap-3" style={{ background: '#18181b', border: '1px solid rgba(255,255,255,0.05)' }}>
          <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: 'rgba(245,158,11,0.1)' }}>
            <Clock className="w-5 h-5 text-amber-500" />
          </div>
          <div>
            <p className="font-heading font-bold text-xl text-amber-400">{documents.filter(d => d.statut_validation === 'en_attente').length}</p>
            <p className="text-xs text-zinc-500">En attente</p>
          </div>
        </div>
        <div className="rounded-xl p-4 flex items-center gap-3" style={{ background: '#18181b', border: '1px solid rgba(255,255,255,0.05)' }}>
          <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: 'rgba(16,185,129,0.1)' }}>
            <CheckCircle className="w-5 h-5 text-emerald-500" />
          </div>
          <div>
            <p className="font-heading font-bold text-xl text-emerald-400">{documents.filter(d => d.statut_validation === 'valide').length}</p>
            <p className="text-xs text-zinc-500">Validés</p>
          </div>
        </div>
        <div className="rounded-xl p-4 flex items-center gap-3" style={{ background: '#18181b', border: '1px solid rgba(255,255,255,0.05)' }}>
          <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: 'rgba(239,68,68,0.1)' }}>
            <XCircle className="w-5 h-5 text-red-500" />
          </div>
          <div>
            <p className="font-heading font-bold text-xl text-red-400">{documents.filter(d => d.statut_validation === 'refuse').length}</p>
            <p className="text-xs text-zinc-500">Refusés</p>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl overflow-hidden" style={{ background: '#18181b', border: '1px solid rgba(255,255,255,0.05)' }}>
        <Table>
          <TableHeader>
            <TableRow className="border-zinc-800 hover:bg-transparent">
              <TableHead className="text-zinc-500 text-xs uppercase tracking-wider">Véhicule</TableHead>
              <TableHead className="text-zinc-500 text-xs uppercase tracking-wider">Type</TableHead>
              <TableHead className="text-zinc-500 text-xs uppercase tracking-wider">Fichier</TableHead>
              <TableHead className="text-zinc-500 text-xs uppercase tracking-wider">Créé par</TableHead>
              <TableHead className="text-zinc-500 text-xs uppercase tracking-wider">Statut</TableHead>
              <TableHead className="text-zinc-500 text-xs uppercase tracking-wider">Validé par</TableHead>
              <TableHead className="text-zinc-500 text-xs uppercase tracking-wider">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={7} className="text-center text-zinc-500 py-12">Chargement...</TableCell></TableRow>
            ) : documents.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="text-center text-zinc-500 py-12"><FileText className="w-8 h-8 mx-auto mb-2 opacity-30" />Aucun document</TableCell></TableRow>
            ) : documents.map(doc => (
              <TableRow key={doc.id} className="border-zinc-800/50 data-row">
                <TableCell><span className="plate-badge">{getMouvementPlaque(doc.mouvement_id)}</span></TableCell>
                <TableCell className="text-sm text-zinc-300">{TYPE_LABELS[doc.type_doc] || doc.type_doc}</TableCell>
                <TableCell className="font-mono text-xs text-zinc-400">{doc.nom_fichier}</TableCell>
                <TableCell className="text-sm text-zinc-400">{doc.createur_nom}</TableCell>
                <TableCell><Badge className={`text-xs border ${STATUT_COLORS[doc.statut_validation] || ''}`}>{STATUT_LABELS[doc.statut_validation] || doc.statut_validation}</Badge></TableCell>
                <TableCell className="text-sm text-zinc-400">{doc.validateur_nom || '-'}</TableCell>
                <TableCell>
                  {doc.statut_validation === "en_attente" && (
                    <div className="flex gap-2">
                      <Button onClick={() => validerDocument(doc.id, 'valider')} size="sm" className="bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-600/20 h-7 text-xs px-2" data-testid={`validate-doc-${doc.id}`}>
                        Valider
                      </Button>
                      <Button onClick={() => validerDocument(doc.id, 'refuser')} size="sm" className="bg-red-600/20 hover:bg-red-600/30 text-red-400 border border-red-600/20 h-7 text-xs px-2" data-testid={`refuse-doc-${doc.id}`}>
                        Refuser
                      </Button>
                    </div>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <AddDocumentDialog open={showAdd} onClose={() => setShowAdd(false)} onSuccess={() => { setShowAdd(false); fetchDocuments(); }} api={api} mouvements={mouvements} />
    </div>
  );
}

function AddDocumentDialog({ open, onClose, onSuccess, api, mouvements }) {
  const [form, setForm] = useState({ mouvement_id: "", type_doc: "pv_saisie", nom_fichier: "" });
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/documents", form);
      toast.success("Document ajouté");
      setForm({ mouvement_id: "", type_doc: "pv_saisie", nom_fichier: "" });
      onSuccess();
    } catch (err) { toast.error(err.response?.data?.detail || "Erreur"); }
    finally { setSaving(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-zinc-900 border-zinc-800 max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-white">Ajouter un Document</DialogTitle>
          <DialogDescription className="text-zinc-500">Associer un document à un mouvement</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label className="text-zinc-400 text-xs uppercase tracking-wider mb-1.5 block">Mouvement</Label>
            <Select value={form.mouvement_id} onValueChange={v => set("mouvement_id", v)}>
              <SelectTrigger className="bg-zinc-950/50 border-zinc-800 text-zinc-300" data-testid="doc-mouvement-select"><SelectValue placeholder="Sélectionner un mouvement" /></SelectTrigger>
              <SelectContent className="bg-zinc-900 border-zinc-800">
                {mouvements.filter(m => m.statut !== 'sorti').map(m => (
                  <SelectItem key={m.id} value={m.id}>{m.vehicule_plaque} - {m.qr_code}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-zinc-400 text-xs uppercase tracking-wider mb-1.5 block">Type de document</Label>
            <Select value={form.type_doc} onValueChange={v => set("type_doc", v)}>
              <SelectTrigger className="bg-zinc-950/50 border-zinc-800 text-zinc-300" data-testid="doc-type-select"><SelectValue /></SelectTrigger>
              <SelectContent className="bg-zinc-900 border-zinc-800">
                <SelectItem value="pv_saisie">PV de Saisie</SelectItem>
                <SelectItem value="quittance">Quittance</SelectItem>
                <SelectItem value="certificat_conformite">Certificat de Conformité</SelectItem>
                <SelectItem value="autre">Autre</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-zinc-400 text-xs uppercase tracking-wider mb-1.5 block">Nom du fichier</Label>
            <Input value={form.nom_fichier} onChange={e => set("nom_fichier", e.target.value)} placeholder="Ex: PV_Saisie_AB1234.pdf" className="bg-zinc-950/50 border-zinc-800 text-white" required data-testid="doc-filename-input" />
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose} className="text-zinc-400" data-testid="doc-cancel">Annuler</Button>
            <Button type="submit" disabled={saving || !form.mouvement_id} className="bg-blue-600 hover:bg-blue-500 text-white" data-testid="doc-submit">{saving ? "Enregistrement..." : "Ajouter"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
