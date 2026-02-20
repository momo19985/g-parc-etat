import { useState, useEffect } from "react";
import { useApi } from "@/App";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select";
import { Car, User, MapPin, CheckCircle, ChevronRight, ChevronLeft } from "lucide-react";

const STEPS = [
  { icon: Car, label: "Véhicule", desc: "Informations du véhicule" },
  { icon: User, label: "Conducteur", desc: "Motif et conducteur" },
  { icon: MapPin, label: "Zone", desc: "Affectation de zone" },
  { icon: CheckCircle, label: "Confirmation", desc: "Vérification et validation" },
];

export default function NouvelleEntreePage() {
  const api = useApi();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [zones, setZones] = useState([]);
  const [vehicules, setVehicules] = useState([]);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    vin: "", plaque: "", marque: "", modele: "", couleur: "", type_vehicule: "prive",
    motif: "saisie", notes: "", conducteur_nom: "", conducteur_tel: "",
    zone: "", emplacement: "",
    create_new_vehicle: true, vehicule_id: "",
  });

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  useEffect(() => {
    api.get("/zones").then(r => setZones(r.data)).catch(() => {});
    api.get("/vehicules").then(r => setVehicules(r.data)).catch(() => {});
  }, []); // eslint-disable-line

  const handleSubmit = async () => {
    setSaving(true);
    try {
      let vehiculeId = form.vehicule_id;
      if (form.create_new_vehicle) {
        const vRes = await api.post("/vehicules", {
          vin: form.vin, plaque: form.plaque, marque: form.marque,
          modele: form.modele, couleur: form.couleur, type_vehicule: form.type_vehicule,
        });
        vehiculeId = vRes.data.id;
      }
      await api.post("/mouvements", {
        vehicule_id: vehiculeId, motif: form.motif, zone: form.zone,
        emplacement: form.emplacement, notes: form.notes,
        conducteur_nom: form.conducteur_nom, conducteur_tel: form.conducteur_tel,
      });
      toast.success("Entrée enregistrée avec succès");
      navigate("/mouvements");
    } catch (err) { toast.error(err.response?.data?.detail || "Erreur lors de l'enregistrement"); }
    finally { setSaving(false); }
  };

  const canNext = () => {
    if (step === 0) {
      if (form.create_new_vehicle) return form.vin && form.plaque && form.marque;
      return form.vehicule_id;
    }
    if (step === 1) return form.motif;
    if (step === 2) return form.zone;
    return true;
  };

  return (
    <div data-testid="nouvelle-entree-page" className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-heading font-bold text-white text-2xl tracking-tight">Nouvelle Entrée</h1>
        <p className="text-sm text-zinc-500 mt-1">Enregistrer un nouveau véhicule dans le parc</p>
      </div>

      {/* Stepper */}
      <div className="flex items-center gap-2" data-testid="entry-stepper">
        {STEPS.map((s, i) => (
          <div key={i} className="flex items-center gap-2 flex-1">
            <div className="flex items-center gap-3 flex-1">
              <div className={`step-circle ${i < step ? 'completed' : i === step ? 'active' : 'pending'}`}>
                {i < step ? <CheckCircle className="w-4 h-4" /> : i + 1}
              </div>
              <div className="hidden lg:block">
                <p className={`text-sm font-medium ${i === step ? 'text-white' : 'text-zinc-500'}`}>{s.label}</p>
                <p className="text-[11px] text-zinc-600">{s.desc}</p>
              </div>
            </div>
            {i < STEPS.length - 1 && <div className="w-8 h-px bg-zinc-800 shrink-0" />}
          </div>
        ))}
      </div>

      {/* Step Content */}
      <div className="rounded-xl p-6" style={{ background: '#18181b', border: '1px solid rgba(255,255,255,0.05)' }}>
        {step === 0 && (
          <div className="space-y-5 animate-fade-in-up">
            <h3 className="font-heading font-bold text-white">Information Véhicule</h3>
            <div className="flex gap-4 mb-4">
              <Button
                type="button" variant={form.create_new_vehicle ? "default" : "ghost"}
                className={form.create_new_vehicle ? "bg-blue-600 text-white" : "text-zinc-400"}
                onClick={() => set("create_new_vehicle", true)} data-testid="new-vehicle-tab"
              >Nouveau véhicule</Button>
              <Button
                type="button" variant={!form.create_new_vehicle ? "default" : "ghost"}
                className={!form.create_new_vehicle ? "bg-blue-600 text-white" : "text-zinc-400"}
                onClick={() => set("create_new_vehicle", false)} data-testid="existing-vehicle-tab"
              >Véhicule existant</Button>
            </div>
            {form.create_new_vehicle ? (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-zinc-400 text-xs uppercase tracking-wider mb-2 block">VIN (Châssis) *</Label>
                  <Input value={form.vin} onChange={e => set("vin", e.target.value)} placeholder="Ex: WBA3B1C51FK195678" className="bg-zinc-950/50 border-zinc-800 text-white h-12 text-base" required data-testid="entry-vin" />
                </div>
                <div>
                  <Label className="text-zinc-400 text-xs uppercase tracking-wider mb-2 block">Plaque *</Label>
                  <Input value={form.plaque} onChange={e => set("plaque", e.target.value)} placeholder="Ex: AB-1234-CD" className="bg-zinc-950/50 border-zinc-800 text-white h-12 text-base font-mono" required data-testid="entry-plaque" />
                </div>
                <div>
                  <Label className="text-zinc-400 text-xs uppercase tracking-wider mb-2 block">Marque *</Label>
                  <Input value={form.marque} onChange={e => set("marque", e.target.value)} placeholder="Ex: Toyota" className="bg-zinc-950/50 border-zinc-800 text-white h-12" required data-testid="entry-marque" />
                </div>
                <div>
                  <Label className="text-zinc-400 text-xs uppercase tracking-wider mb-2 block">Modèle</Label>
                  <Input value={form.modele} onChange={e => set("modele", e.target.value)} placeholder="Ex: Hilux" className="bg-zinc-950/50 border-zinc-800 text-white h-12" data-testid="entry-modele" />
                </div>
                <div>
                  <Label className="text-zinc-400 text-xs uppercase tracking-wider mb-2 block">Couleur</Label>
                  <Input value={form.couleur} onChange={e => set("couleur", e.target.value)} placeholder="Ex: Blanc" className="bg-zinc-950/50 border-zinc-800 text-white h-12" data-testid="entry-couleur" />
                </div>
                <div>
                  <Label className="text-zinc-400 text-xs uppercase tracking-wider mb-2 block">Type</Label>
                  <Select value={form.type_vehicule} onValueChange={v => set("type_vehicule", v)}>
                    <SelectTrigger className="bg-zinc-950/50 border-zinc-800 text-zinc-300 h-12" data-testid="entry-type"><SelectValue /></SelectTrigger>
                    <SelectContent className="bg-zinc-900 border-zinc-800">
                      <SelectItem value="prive">Privé</SelectItem>
                      <SelectItem value="etat">État</SelectItem>
                      <SelectItem value="saisi">Saisi</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            ) : (
              <div>
                <Label className="text-zinc-400 text-xs uppercase tracking-wider mb-2 block">Sélectionner un véhicule existant</Label>
                <Select value={form.vehicule_id} onValueChange={v => set("vehicule_id", v)}>
                  <SelectTrigger className="bg-zinc-950/50 border-zinc-800 text-zinc-300 h-12" data-testid="entry-select-vehicle"><SelectValue placeholder="Choisir un véhicule..." /></SelectTrigger>
                  <SelectContent className="bg-zinc-900 border-zinc-800">
                    {vehicules.filter(v => v.statut !== "stocke" && v.statut !== "en_traitement").map(v => (
                      <SelectItem key={v.id} value={v.id}>{v.plaque} - {v.marque} {v.modele}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
        )}

        {step === 1 && (
          <div className="space-y-5 animate-fade-in-up">
            <h3 className="font-heading font-bold text-white">Motif et Conducteur</h3>
            <div>
              <Label className="text-zinc-400 text-xs uppercase tracking-wider mb-2 block">Motif d'entrée *</Label>
              <Select value={form.motif} onValueChange={v => set("motif", v)}>
                <SelectTrigger className="bg-zinc-950/50 border-zinc-800 text-zinc-300 h-12" data-testid="entry-motif"><SelectValue /></SelectTrigger>
                <SelectContent className="bg-zinc-900 border-zinc-800">
                  <SelectItem value="saisie">Saisie</SelectItem>
                  <SelectItem value="immatriculation">Immatriculation</SelectItem>
                  <SelectItem value="controle_technique">Contrôle Technique</SelectItem>
                  <SelectItem value="fourriere">Fourrière</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-zinc-400 text-xs uppercase tracking-wider mb-2 block">Nom du conducteur</Label>
                <Input value={form.conducteur_nom} onChange={e => set("conducteur_nom", e.target.value)} placeholder="Nom complet" className="bg-zinc-950/50 border-zinc-800 text-white h-12" data-testid="entry-conducteur-nom" />
              </div>
              <div>
                <Label className="text-zinc-400 text-xs uppercase tracking-wider mb-2 block">Téléphone</Label>
                <Input value={form.conducteur_tel} onChange={e => set("conducteur_tel", e.target.value)} placeholder="+223 XX XX XXXX" className="bg-zinc-950/50 border-zinc-800 text-white h-12 font-mono" data-testid="entry-conducteur-tel" />
              </div>
            </div>
            <div>
              <Label className="text-zinc-400 text-xs uppercase tracking-wider mb-2 block">Notes</Label>
              <Textarea value={form.notes} onChange={e => set("notes", e.target.value)} placeholder="Notes supplémentaires..." className="bg-zinc-950/50 border-zinc-800 text-white min-h-[100px]" data-testid="entry-notes" />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5 animate-fade-in-up">
            <h3 className="font-heading font-bold text-white">Affectation de Zone</h3>
            <div className="grid grid-cols-1 gap-3">
              {zones.map(z => (
                <button
                  key={z.id}
                  onClick={() => set("zone", z.id)}
                  className={`text-left p-4 rounded-lg border transition-all ${form.zone === z.id ? 'border-blue-500 bg-blue-500/10' : 'border-zinc-800 hover:border-zinc-700 bg-zinc-950/30'}`}
                  data-testid={`zone-select-${z.id}`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-white font-medium">{z.nom}</p>
                      <p className="text-xs text-zinc-500 mt-0.5">{z.occupe} / {z.capacite} occupé(s)</p>
                    </div>
                    <div className="text-right">
                      <div className="w-20 h-2 rounded-full bg-zinc-800 overflow-hidden">
                        <div className="h-full rounded-full bg-blue-500 transition-all" style={{ width: `${(z.occupe / z.capacite) * 100}%` }} />
                      </div>
                      <p className="text-[11px] text-zinc-600 mt-1 font-mono">{Math.round((z.occupe / z.capacite) * 100)}%</p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
            <div>
              <Label className="text-zinc-400 text-xs uppercase tracking-wider mb-2 block">Emplacement (optionnel)</Label>
              <Input value={form.emplacement} onChange={e => set("emplacement", e.target.value)} placeholder="Ex: Allée B, Emplacement 45" className="bg-zinc-950/50 border-zinc-800 text-white h-12 font-mono" data-testid="entry-emplacement" />
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5 animate-fade-in-up">
            <h3 className="font-heading font-bold text-white">Récapitulatif</h3>
            <div className="grid grid-cols-2 gap-4">
              <SummaryItem label="Plaque" value={form.create_new_vehicle ? form.plaque : vehicules.find(v => v.id === form.vehicule_id)?.plaque || '-'} mono />
              <SummaryItem label="VIN" value={form.create_new_vehicle ? form.vin : '-'} mono />
              <SummaryItem label="Marque" value={form.create_new_vehicle ? `${form.marque} ${form.modele}` : vehicules.find(v => v.id === form.vehicule_id)?.marque || '-'} />
              <SummaryItem label="Type" value={{ prive: "Privé", etat: "État", saisi: "Saisi" }[form.type_vehicule]} />
              <SummaryItem label="Motif" value={{ saisie: "Saisie", immatriculation: "Immatriculation", controle_technique: "Contrôle Technique", fourriere: "Fourrière" }[form.motif]} />
              <SummaryItem label="Zone" value={zones.find(z => z.id === form.zone)?.nom || '-'} />
              <SummaryItem label="Conducteur" value={form.conducteur_nom || '-'} />
              <SummaryItem label="Téléphone" value={form.conducteur_tel || '-'} mono />
            </div>
            {form.notes && <SummaryItem label="Notes" value={form.notes} />}
          </div>
        )}
      </div>

      {/* Navigation */}
      <div className="flex justify-between">
        <Button
          onClick={() => setStep(s => s - 1)} disabled={step === 0}
          variant="ghost" className="text-zinc-400 gap-2" data-testid="entry-prev-step"
        ><ChevronLeft className="w-4 h-4" /> Précédent</Button>
        {step < 3 ? (
          <Button
            onClick={() => setStep(s => s + 1)} disabled={!canNext()}
            className="bg-blue-600 hover:bg-blue-500 text-white gap-2" data-testid="entry-next-step"
          >Suivant <ChevronRight className="w-4 h-4" /></Button>
        ) : (
          <Button
            onClick={handleSubmit} disabled={saving}
            className="bg-emerald-600 hover:bg-emerald-500 text-white gap-2" style={{ boxShadow: '0 0 15px rgba(16,185,129,0.4)' }} data-testid="entry-submit"
          >{saving ? "Enregistrement..." : "Enregistrer l'entrée"}</Button>
        )}
      </div>
    </div>
  );
}

function SummaryItem({ label, value, mono }) {
  return (
    <div className="p-3 rounded-lg" style={{ background: 'rgba(9,9,11,0.5)', border: '1px solid rgba(255,255,255,0.04)' }}>
      <p className="text-[11px] text-zinc-600 uppercase tracking-wider mb-1">{label}</p>
      <p className={`text-sm text-white ${mono ? 'font-mono' : ''}`}>{value}</p>
    </div>
  );
}
