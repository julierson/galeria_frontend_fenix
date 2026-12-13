import { useEffect, useRef, useState } from 'react';
import { CalendarClock, ChevronDown, IdCard, LogOut, User, UserCircle2 } from 'lucide-react';
import { usuarioService } from '../services/usuarioService';

interface UserAccountMenuProps {
  nickname: string;
  username: string;
  idEmpresa: number;
  onOpenMeusDados: () => void;
  onOpenRotina: () => void;
  onLogout: () => void;
}

function getSaudacao(): string {
  const hora = new Date().getHours();
  if (hora < 12) return 'Bom dia,';
  if (hora < 18) return 'Boa tarde,';
  return 'Boa noite,';
}

export function UserAccountMenu({
  nickname,
  username,
  idEmpresa,
  onOpenMeusDados,
  onOpenRotina,
  onLogout,
}: UserAccountMenuProps) {
  const [open, setOpen] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;

    async function loadAvatar() {
      if (!username) return;
      const blob = await usuarioService.getAvatar(idEmpresa, username);
      if (active && blob) {
        objectUrl = URL.createObjectURL(blob);
        setAvatarUrl(objectUrl);
      }
    }

    loadAvatar();
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [idEmpresa, username]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-2 sm:gap-3 rounded-2xl border border-slate-700/80 bg-slate-900/90 hover:bg-slate-800/90 px-2.5 sm:px-3.5 py-1.5 transition cursor-pointer shadow-sm"
      >
        <div className="hidden sm:block text-right leading-tight">
          <p className="text-[11px] text-slate-400">{getSaudacao()}</p>
          <p className="text-xs font-bold text-white uppercase tracking-wide">{nickname}</p>
        </div>

        <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-full border-2 border-indigo-400/60 bg-slate-800 overflow-hidden flex items-center justify-center shrink-0">
          {avatarUrl ? (
            <img src={avatarUrl} alt={nickname} className="h-full w-full object-cover" />
          ) : (
            <User className="h-5 w-5 text-slate-300" />
          )}
        </div>

        <ChevronDown
          className={`h-4 w-4 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl overflow-hidden z-50">
          {/* Header MINHA CONTA */}
          <div className="flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-sky-600 px-4 py-3 text-white">
            <UserCircle2 className="h-4 w-4" />
            <span className="text-xs font-bold uppercase tracking-wider">Minha Conta</span>
          </div>

          {/* Itens */}
          <div className="p-2 space-y-1">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onOpenMeusDados();
              }}
              className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800 transition cursor-pointer"
            >
              <span className="h-8 w-8 rounded-lg bg-sky-500/15 border border-sky-400/20 flex items-center justify-center text-sky-400">
                <IdCard className="h-4 w-4" />
              </span>
              Meus Dados
            </button>

            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onOpenRotina();
              }}
              className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800 transition cursor-pointer"
            >
              <span className="h-8 w-8 rounded-lg bg-indigo-500/15 border border-indigo-400/20 flex items-center justify-center text-indigo-400">
                <CalendarClock className="h-4 w-4" />
              </span>
              Rotina Automática
            </button>

            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onLogout();
              }}
              className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800 transition cursor-pointer"
            >
              <span className="h-8 w-8 rounded-lg bg-rose-500/15 border border-rose-400/20 flex items-center justify-center text-rose-400">
                <LogOut className="h-4 w-4" />
              </span>
              Sair
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
