import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Images, Paperclip, Building2, Globe2, Loader2, Archive } from 'lucide-react';
import { authService } from '../services/authService';
import { empresaService, EmpresaOption, SisEmpresaOption } from '../services/empresaService';
import { BrandLogo } from '../components/BrandLogo';
import { GaleriaPanel } from '../components/GaleriaPanel';
import { GaleriaBackupPanel } from '../components/GaleriaBackupPanel';
import { MeusDadosModal } from '../components/MeusDadosModal';
import { UserAccountMenu } from '../components/UserAccountMenu';
import { TipoGaleria } from '../types/galeria';

type AbaGaleria = TipoGaleria | 'backups';

export function DashboardPage() {
  const navigate = useNavigate();
  const [aba, setAba] = useState<AbaGaleria>('fotos');
  const [modoGeral, setModoGeral] = useState(false);
  const user = authService.getUser();
  const [nickname, setNickname] = useState(user?.nickname || user?.username || '');
  const [meusDadosOpen, setMeusDadosOpen] = useState(false);

  const [empresas, setEmpresas] = useState<EmpresaOption[]>([]);
  const [loadingEmpresas, setLoadingEmpresas] = useState(true);
  const [idSisEmpresa, setIdSisEmpresa] = useState<number | null>(null);
  const [idEmpresa, setIdEmpresa] = useState<number>(() => authService.getIdEmpresa());

  const sisEmpresas = useMemo<SisEmpresaOption[]>(() => {
    const map = new Map<number, string>();
    for (const emp of empresas) {
      if (emp.sisEmpresaId != null && !map.has(emp.sisEmpresaId)) {
        map.set(emp.sisEmpresaId, emp.sisEmpresaNome || `Empresa #${emp.sisEmpresaId}`);
      }
    }
    return Array.from(map.entries())
      .map(([id, nome]) => ({ id, nome }))
      .sort((a, b) => a.id - b.id);
  }, [empresas]);

  const subEmpresas = useMemo<EmpresaOption[]>(() => {
    if (sisEmpresas.length === 0 || idSisEmpresa == null) {
      return empresas;
    }
    return empresas.filter((e) => e.sisEmpresaId === idSisEmpresa);
  }, [empresas, sisEmpresas.length, idSisEmpresa]);

  useEffect(() => {
    let active = true;
    async function loadEmpresas() {
      if (!user?.id) {
        setLoadingEmpresas(false);
        return;
      }
      setLoadingEmpresas(true);
      try {
        const lista = await empresaService.listarParaUsuario(user.id);
        if (!active) return;
        setEmpresas(lista);

        if (lista.length > 0) {
          const atual = lista.find((e) => e.id === idEmpresa) ?? lista[0];
          setIdSisEmpresa(atual.sisEmpresaId ?? null);
          setIdEmpresa(atual.id);
          authService.setEmpresa(atual.id, atual.nome);
        }
      } catch {
        // mantém idEmpresa atual se falhar
      } finally {
        if (active) setLoadingEmpresas(false);
      }
    }
    loadEmpresas();
    return () => {
      active = false;
    };
  }, [user?.id]);

  function handleChangeSisEmpresa(novoSisId: number) {
    setIdSisEmpresa(novoSisId);
    const filtradas = empresas.filter((e) => e.sisEmpresaId === novoSisId);
    if (filtradas.length > 0) {
      const primeira = filtradas[0];
      setIdEmpresa(primeira.id);
      authService.setEmpresa(primeira.id, primeira.nome);
    }
  }

  function handleChangeEmpresa(novoId: number) {
    const emp = empresas.find((e) => e.id === novoId);
    setIdEmpresa(novoId);
    if (emp?.sisEmpresaId != null) {
      setIdSisEmpresa(emp.sisEmpresaId);
    }
    authService.setEmpresa(novoId, emp?.nome);
  }

  function handleLogout() {
    authService.logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-20 border-b border-slate-800 bg-slate-950/85 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 space-y-2.5 lg:space-y-0 lg:flex lg:items-center lg:justify-between lg:gap-4">
          {/* Linha 1 no mobile: Logo + Conta */}
          <div className="flex items-center justify-between gap-3">
            <BrandLogo size="sm" />
            <div className="lg:hidden">
              <UserAccountMenu
                nickname={nickname}
                username={user?.username || ''}
                idEmpresa={user?.idEmpresa ?? idEmpresa}
                onOpenMeusDados={() => setMeusDadosOpen(true)}
                onOpenRotina={() => navigate('/rotina')}
                onLogout={handleLogout}
              />
            </div>
          </div>

          {/* Escopo: Por Empresa ou Geral */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 lg:flex-1 lg:justify-center">
            <div className="grid grid-cols-2 sm:inline-flex rounded-lg border border-slate-800 bg-slate-900 p-0.5">
              <button
                type="button"
                onClick={() => setModoGeral(false)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 sm:py-1 text-[11px] font-semibold transition cursor-pointer ${
                  !modoGeral ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Building2 className="h-3.5 w-3.5" />
                Por Empresa
              </button>
              <button
                type="button"
                onClick={() => setModoGeral(true)}
                disabled={empresas.length === 0}
                className={`inline-flex items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 sm:py-1 text-[11px] font-semibold transition cursor-pointer disabled:opacity-40 ${
                  modoGeral ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Globe2 className="h-3.5 w-3.5" />
                Geral ({empresas.length})
              </button>
            </div>

            {!modoGeral && (
              loadingEmpresas ? (
                <span className="text-xs text-slate-400 inline-flex items-center gap-1">
                  <Loader2 className="h-3 w-3 animate-spin" /> Carregando...
                </span>
              ) : empresas.length > 0 ? (
                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                  {sisEmpresas.length > 0 && (
                    <select
                      aria-label="Empresa"
                      value={idSisEmpresa ?? ''}
                      onChange={(e) => handleChangeSisEmpresa(Number(e.target.value))}
                      className="w-full sm:w-auto sm:max-w-52 rounded-lg border border-indigo-500/40 bg-slate-900 px-2.5 py-1.5 sm:py-1 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none cursor-pointer"
                    >
                      {sisEmpresas.map((sis) => (
                        <option key={sis.id} value={sis.id}>
                          {sis.id} - {sis.nome}
                        </option>
                      ))}
                    </select>
                  )}

                  <select
                    aria-label="Sub-Empresa"
                    value={idEmpresa}
                    onChange={(e) => handleChangeEmpresa(Number(e.target.value))}
                    className="w-full sm:w-auto sm:max-w-56 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 sm:py-1 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none cursor-pointer"
                  >
                    {subEmpresas.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.id} - {emp.nome}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <span className="text-xs text-slate-400">Empresa #{idEmpresa}</span>
              )
            )}
          </div>

          <div className="hidden lg:block">
            <UserAccountMenu
              nickname={nickname}
              username={user?.username || ''}
              idEmpresa={user?.idEmpresa ?? idEmpresa}
              onOpenMeusDados={() => setMeusDadosOpen(true)}
              onOpenRotina={() => navigate('/rotina')}
              onLogout={handleLogout}
            />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5 sm:space-y-6">
        {/* Tabs */}
        <div className="grid grid-cols-3 sm:inline-flex w-full sm:w-auto rounded-xl border border-slate-800 bg-slate-900/70 p-1 gap-1">
          <button
            type="button"
            onClick={() => setAba('fotos')}
            className={`inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-lg px-2.5 sm:px-4 py-2 text-xs font-semibold transition cursor-pointer ${
              aba === 'fotos'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Images className="h-4 w-4 shrink-0" />
            <span className="sm:hidden">Fotos</span>
            <span className="hidden sm:inline">Fotos de Clientes</span>
          </button>
          <button
            type="button"
            onClick={() => setAba('anexos')}
            className={`inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-lg px-2.5 sm:px-4 py-2 text-xs font-semibold transition cursor-pointer ${
              aba === 'anexos'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Paperclip className="h-4 w-4 shrink-0" />
            <span className="sm:hidden">Anexos</span>
            <span className="hidden sm:inline">Anexos de Clientes</span>
          </button>
          <button
            type="button"
            onClick={() => setAba('backups')}
            className={`inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-lg px-2.5 sm:px-4 py-2 text-xs font-semibold transition cursor-pointer ${
              aba === 'backups'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Archive className="h-4 w-4 shrink-0" />
            <span className="sm:hidden">Backups</span>
            <span className="hidden sm:inline">Backups (.zip)</span>
          </button>
        </div>

        {aba === 'backups' ? (
          <GaleriaBackupPanel idEmpresa={idEmpresa} modoGeral={modoGeral} />
        ) : (
          <GaleriaPanel tipo={aba} idEmpresa={idEmpresa} modoGeral={modoGeral} empresas={empresas} />
        )}
      </main>

      <MeusDadosModal
        open={meusDadosOpen}
        idEmpresa={idEmpresa}
        onClose={() => setMeusDadosOpen(false)}
        onUpdated={(novoNome) => setNickname(novoNome)}
      />
    </div>
  );
}
