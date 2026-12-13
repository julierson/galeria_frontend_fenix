import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { authService } from '../services/authService';
import { empresaService, EmpresaOption } from '../services/empresaService';
import { BrandLogo } from '../components/BrandLogo';
import { GaleriaRotinaPanel } from '../components/GaleriaRotinaPanel';
import { MeusDadosModal } from '../components/MeusDadosModal';
import { UserAccountMenu } from '../components/UserAccountMenu';

export function RotinaPage() {
  const navigate = useNavigate();
  const user = authService.getUser();
  const [nickname, setNickname] = useState(user?.nickname || user?.username || '');
  const [empresas, setEmpresas] = useState<EmpresaOption[]>([]);
  const [meusDadosOpen, setMeusDadosOpen] = useState(false);

  useEffect(() => {
    let active = true;
    empresaService
      .listarParaUsuario(user?.id)
      .then((lista) => {
        if (active) setEmpresas(lista);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user?.id]);

  function handleLogout() {
    authService.logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="sticky top-0 z-20 border-b border-slate-800 bg-slate-950/85 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" />
            <div className="h-5 w-px bg-slate-800 hidden sm:block" />
            <button
              type="button"
              onClick={() => navigate('/galeria')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Voltar para Galeria
            </button>
          </div>

          <UserAccountMenu
            nickname={nickname}
            username={user?.username || ''}
            idEmpresa={user?.idEmpresa ?? authService.getIdEmpresa()}
            onOpenMeusDados={() => setMeusDadosOpen(true)}
            onOpenRotina={() => navigate('/rotina')}
            onLogout={handleLogout}
          />
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-3 sm:px-6 py-6 space-y-6">
        <div>
          <h1 className="text-xl font-bold text-white">Configuração — Rotina Automática</h1>
          <p className="text-xs text-slate-400 mt-1">
            Gerencie o agendamento automático da galeria para as empresas ativas.
          </p>
        </div>

        <GaleriaRotinaPanel empresas={empresas} />
      </main>

      <MeusDadosModal
        open={meusDadosOpen}
        idEmpresa={user?.idEmpresa ?? authService.getIdEmpresa()}
        onClose={() => setMeusDadosOpen(false)}
        onUpdated={(novoNome) => setNickname(novoNome)}
      />
    </div>
  );
}
