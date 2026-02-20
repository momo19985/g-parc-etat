import { NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Car,
  ArrowLeftRight,
  PlusCircle,
  FileText,
  Bell,
  History,
  Shield,
} from "lucide-react";

const NAV_ITEMS = [
  { to: "/", icon: LayoutDashboard, label: "Tableau de Bord", testId: "nav-dashboard" },
  { to: "/vehicules", icon: Car, label: "Véhicules", testId: "nav-vehicules" },
  { to: "/mouvements", icon: ArrowLeftRight, label: "Mouvements", testId: "nav-mouvements" },
  { to: "/nouvelle-entree", icon: PlusCircle, label: "Nouvelle Entrée", testId: "nav-nouvelle-entree" },
  { to: "/documents", icon: FileText, label: "Documents", testId: "nav-documents" },
  { to: "/alertes", icon: Bell, label: "Alertes", testId: "nav-alertes" },
  { to: "/audit", icon: History, label: "Journal d'Audit", testId: "nav-audit" },
];

export default function Sidebar() {
  const location = useLocation();

  return (
    <aside
      className="fixed left-0 top-0 bottom-0 w-64 flex flex-col z-40"
      style={{ background: 'rgba(9,9,11,0.95)', backdropFilter: 'blur(20px)', borderRight: '1px solid rgba(255,255,255,0.06)' }}
      data-testid="sidebar"
    >
      {/* Logo */}
      <div className="h-16 flex items-center px-5 gap-3" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center glow-blue">
          <Shield className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="font-heading font-bold text-white text-base tracking-tight" data-testid="app-logo">G-PARC</h1>
          <p className="text-[10px] text-zinc-500 font-mono tracking-widest uppercase">ÉTAT</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 px-3 space-y-1" data-testid="sidebar-nav">
        {NAV_ITEMS.map((item) => {
          const isActive = item.to === "/" ? location.pathname === "/" : location.pathname.startsWith(item.to);
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={`sidebar-link flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm ${
                isActive ? "active text-white" : "text-zinc-500"
              }`}
              data-testid={item.testId}
            >
              <item.icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-5 py-4" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
        <p className="text-[10px] text-zinc-600 font-mono">G-PARC ÉTAT v1.0</p>
        <p className="text-[10px] text-zinc-700 font-mono">Système de Gestion du Parc</p>
      </div>
    </aside>
  );
}
