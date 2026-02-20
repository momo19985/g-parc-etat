import Sidebar from "@/components/Sidebar";
import { useAuth } from "@/App";
import { LogOut, Shield } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

const ROLE_LABELS = { admin: "Administrateur", inspecteur: "Inspecteur", agent: "Agent" };

export default function Layout({ children }) {
  const { user, logout } = useAuth();

  return (
    <div className="flex min-h-screen" style={{ background: '#09090b' }} data-testid="app-layout">
      <Sidebar />
      <div className="flex-1 ml-64">
        {/* Header */}
        <header
          className="sticky top-0 z-50 h-16 flex items-center justify-between px-6"
          style={{ background: 'rgba(9,9,11,0.8)', backdropFilter: 'blur(12px)', borderBottom: '1px solid rgba(255,255,255,0.06)' }}
          data-testid="app-header"
        >
          <div />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-white/5 transition-colors"
                data-testid="user-menu-trigger"
              >
                <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-sm font-bold">
                  {user?.nom?.charAt(0)}
                </div>
                <div className="text-left">
                  <div className="text-sm text-white font-medium">{user?.nom}</div>
                  <div className="text-xs text-zinc-500">{ROLE_LABELS[user?.role] || user?.role}</div>
                </div>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48 bg-zinc-900 border-zinc-800">
              <DropdownMenuItem className="text-zinc-400 text-xs gap-2" disabled>
                <Shield className="w-3 h-3" />
                {user?.email}
              </DropdownMenuItem>
              <DropdownMenuSeparator className="bg-zinc-800" />
              <DropdownMenuItem
                className="text-red-400 gap-2 cursor-pointer focus:text-red-300 focus:bg-red-500/10"
                onClick={logout}
                data-testid="logout-button"
              >
                <LogOut className="w-4 h-4" />
                Déconnexion
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>

        {/* Content */}
        <main className="p-6 animate-fade-in-up" data-testid="main-content">
          {children}
        </main>
      </div>
    </div>
  );
}
