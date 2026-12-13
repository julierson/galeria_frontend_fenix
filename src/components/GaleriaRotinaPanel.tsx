import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { Clock, Play, Save, RefreshCw, Loader2, CheckCircle2, AlertTriangle, CalendarClock, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import { EmpresaOption } from '../services/empresaService';

interface GaleriaRotinaPanelProps {
  empresas: EmpresaOption[];
}

interface GaleriaRotinaConfig {
  ativo: boolean;
  horario: string;
  vezesPorDia: number;
  acao: string;
  escopo: 'AMBOS' | 'FOTOS' | 'ANEXOS';
  empresasIds: number[];
  executandoAgora: boolean;
  ultimaExecucao: string;
  ultimoStatus: string;
  historico: string[];
}

type PassoRotina = 'COMPRESSAO' | 'ARQUIVO' | 'LIMPEZA';

function parsePassos(acao: string): Set<PassoRotina> {
  const upper = (acao || '').toUpperCase();
  if (upper === 'COMPLETO') return new Set(['COMPRESSAO', 'ARQUIVO', 'LIMPEZA']);
  if (upper === 'APENAS_GERAR' || !upper) return new Set(['ARQUIVO']);
  const set = new Set<PassoRotina>();
  if (upper.includes('COMPRESSAO')) set.add('COMPRESSAO');
  if (upper.includes('ARQUIVO')) set.add('ARQUIVO');
  if (upper.includes('LIMPEZA')) set.add('LIMPEZA');
  return set.size > 0 ? set : new Set(['ARQUIVO']);
}

function serializePassos(set: Set<PassoRotina>): string {
  const ordem: PassoRotina[] = ['COMPRESSAO', 'ARQUIVO', 'LIMPEZA'];
  const ativos = ordem.filter((p) => set.has(p));
  return ativos.length > 0 ? ativos.join(',') : 'ARQUIVO';
}

function calcularPreviaHorarios(horarioBase: string, vezesPorDia: number): string[] {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(horarioBase);
  if (!match) return [];
  const baseMin = Number(match[1]) * 60 + Number(match[2]);
  const qtd = Math.max(1, Math.min(24, vezesPorDia));
  const intervalo = Math.floor((24 * 60) / qtd);
  const lista: string[] = [];
  for (let i = 0; i < qtd; i++) {
    const total = (baseMin + i * intervalo) % (24 * 60);
    const h = String(Math.floor(total / 60)).padStart(2, '0');
    const m = String(total % 60).padStart(2, '0');
    lista.push(`${h}:${m}`);
  }
  return lista;
}

export function GaleriaRotinaPanel({ empresas }: GaleriaRotinaPanelProps) {
  const [config, setConfig] = useState<GaleriaRotinaConfig>({
    ativo: false,
    horario: '23:00',
    vezesPorDia: 1,
    acao: 'ARQUIVO',
    escopo: 'AMBOS',
    empresasIds: [],
    executandoAgora: false,
    ultimaExecucao: '',
    ultimoStatus: 'Carregando...',
    historico: [],
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [triggering, setTriggering] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const carregar = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get<GaleriaRotinaConfig>('/api/galeria/rotina');
      setConfig({
        ...data,
        empresasIds: Array.isArray(data?.empresasIds) ? data.empresasIds : [],
        historico: Array.isArray(data?.historico) ? data.historico : [],
      });
    } catch {
      setFeedback({ type: 'error', text: 'Não foi possível carregar a configuração da rotina.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  useEffect(() => {
    if (!config.executandoAgora) return;
    const timer = setInterval(async () => {
      try {
        const { data } = await api.get<GaleriaRotinaConfig>('/api/galeria/rotina');
        setConfig((prev) => ({
          ...data,
          empresasIds: Array.isArray(data?.empresasIds) ? data.empresasIds : prev.empresasIds,
        }));
      } catch {
        // ignora falha momentânea de polling
      }
    }, 2000);
    return () => clearInterval(timer);
  }, [config.executandoAgora]);

  const horariosPrevistos = useMemo(
    () => calcularPreviaHorarios(config.horario, config.vezesPorDia),
    [config.horario, config.vezesPorDia]
  );

  const passosAtivos = useMemo(() => parsePassos(config.acao), [config.acao]);

  function togglePasso(passo: PassoRotina) {
    const next = new Set(passosAtivos);
    if (next.has(passo)) {
      if (next.size === 1) return; // mantém pelo menos 1 ação marcada
      next.delete(passo);
    } else {
      next.add(passo);
    }
    setConfig({ ...config, acao: serializePassos(next) });
  }

  const todasEmpresas = config.empresasIds.length === 0;

  function toggleEmpresa(id: number) {
    const atual = new Set(config.empresasIds);
    if (atual.has(id)) {
      atual.delete(id);
    } else {
      atual.add(id);
    }
    setConfig({ ...config, empresasIds: Array.from(atual) });
  }

  async function handleSalvar(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const { data } = await api.put<GaleriaRotinaConfig>('/api/galeria/rotina', config);
      setConfig({
        ...data,
        empresasIds: Array.isArray(data?.empresasIds) ? data.empresasIds : config.empresasIds,
      });
      setFeedback({ type: 'success', text: 'Configuração da rotina salva com sucesso!' });
    } catch {
      setFeedback({ type: 'error', text: 'Erro ao salvar configuração. Verifique o horário (HH:mm).' });
    } finally {
      setSaving(false);
    }
  }

  async function handleExecutarAgora() {
    setTriggering(true);
    setFeedback(null);
    try {
      const { data } = await api.post<GaleriaRotinaConfig>('/api/galeria/rotina/executar-agora');
      setConfig({
        ...data,
        empresasIds: Array.isArray(data?.empresasIds) ? data.empresasIds : config.empresasIds,
      });
      setFeedback({ type: 'success', text: 'Rotina disparada em segundo plano! Clique em Atualizar Status para acompanhar.' });
    } catch {
      setFeedback({ type: 'error', text: 'Não foi possível iniciar a rotina agora.' });
    } finally {
      setTriggering(false);
    }
  }

  async function handleLimparLog() {
    setFeedback(null);
    try {
      const { data } = await api.delete<GaleriaRotinaConfig>('/api/galeria/rotina/log');
      setConfig({
        ...data,
        empresasIds: Array.isArray(data?.empresasIds) ? data.empresasIds : config.empresasIds,
      });
      setFeedback({ type: 'success', text: 'Log de execução limpo com sucesso.' });
    } catch {
      setFeedback({ type: 'error', text: 'Não foi possível limpar o log da rotina.' });
    }
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-10 text-center text-sm text-slate-400">
        <Loader2 className="h-5 w-5 animate-spin mx-auto mb-2 text-indigo-400" />
        Carregando configuração da rotina...
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Formulário de Configuração */}
      <form
        onSubmit={handleSalvar}
        className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-5"
      >
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-indigo-500/15 border border-indigo-400/20 flex items-center justify-center">
              <CalendarClock className="h-5 w-5 text-indigo-400" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Agendamento Automático</h2>
              <p className="text-xs text-slate-400">Configure horário, frequência diária e ação da rotina da galeria</p>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={config.ativo}
              onChange={(e) => setConfig({ ...config, ativo: e.target.checked })}
              className="h-4 w-4 rounded border-slate-600 bg-slate-800 text-indigo-500 cursor-pointer"
            />
            <span className={`text-xs font-semibold ${config.ativo ? 'text-emerald-400' : 'text-slate-400'}`}>
              {config.ativo ? 'Ativa' : 'Desativada'}
            </span>
          </label>
        </div>

        {feedback && (
          <div
            className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-xs ${
              feedback.type === 'success'
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertTriangle className="h-4 w-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Horário inicial</label>
            <div className="relative">
              <Clock className="h-4 w-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="time"
                value={config.horario}
                onChange={(e) => setConfig({ ...config, horario: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950/70 pl-9 pr-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Quantas vezes por dia</label>
            <select
              value={config.vezesPorDia}
              onChange={(e) => setConfig({ ...config, vezesPorDia: Number(e.target.value) })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none cursor-pointer"
            >
              <option value={1}>1x ao dia (a cada 24h)</option>
              <option value={2}>2x ao dia (a cada 12h)</option>
              <option value={3}>3x ao dia (a cada 8h)</option>
              <option value={4}>4x ao dia (a cada 6h)</option>
              <option value={6}>6x ao dia (a cada 4h)</option>
            </select>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-2">
              Ações executadas <span className="text-slate-500">(selecione uma ou mais)</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {(
                [
                  { key: 'COMPRESSAO', label: 'Comprimir', desc: 'Reduz tamanho das imagens' },
                  { key: 'ARQUIVO', label: 'Gerar Arquivo', desc: 'Grava arquivos no disco' },
                  { key: 'LIMPEZA', label: 'Limpar Banco', desc: 'Remove binário já salvo' },
                ] as const
              ).map((opt) => {
                const checked = passosAtivos.has(opt.key);
                return (
                  <label
                    key={opt.key}
                    className={`flex items-start gap-2.5 rounded-xl border p-3 cursor-pointer transition ${
                      checked
                        ? 'border-indigo-500/60 bg-indigo-500/15 text-white'
                        : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => togglePasso(opt.key)}
                      className="mt-0.5 rounded border-slate-600 bg-slate-800 text-indigo-500 cursor-pointer"
                    />
                    <div className="leading-tight">
                      <p className="text-xs font-semibold text-white">{opt.label}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">{opt.desc}</p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Escopo</label>
            <select
              value={config.escopo}
              onChange={(e) =>
                setConfig({ ...config, escopo: e.target.value as 'AMBOS' | 'FOTOS' | 'ANEXOS' })
              }
              className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none cursor-pointer"
            >
              <option value="AMBOS">Fotos e Anexos</option>
              <option value="FOTOS">Somente Fotos</option>
              <option value="ANEXOS">Somente Anexos</option>
            </select>
          </div>

          {/* Seleção de Empresas */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <label className="text-xs font-medium text-slate-400">
                Empresas Ativas ({todasEmpresas ? 'Todas automaticamente' : `${config.empresasIds.length} de ${empresas.length} selecionada(s)`})
              </label>
              <button
                type="button"
                onClick={() =>
                  setConfig({
                    ...config,
                    empresasIds:
                      config.empresasIds.length === empresas.length
                        ? []
                        : empresas.map((e) => e.id),
                  })
                }
                className="text-[11px] font-semibold px-2.5 py-1 rounded-md border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 transition cursor-pointer"
              >
                {config.empresasIds.length === empresas.length ? 'Desmarcar Todas' : 'Selecionar Todas'}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-56 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950/50 p-2.5">
              {empresas.map((emp) => {
                const checked = config.empresasIds.includes(emp.id);
                return (
                  <label
                    key={emp.id}
                    className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs cursor-pointer transition ${
                      checked
                        ? 'bg-indigo-500/15 text-indigo-200 border border-indigo-500/40'
                        : 'text-slate-300 hover:bg-slate-900 border border-transparent'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleEmpresa(emp.id)}
                      className="rounded border-slate-600 bg-slate-800 text-indigo-500 cursor-pointer"
                    />
                    <span className="truncate">
                      {emp.id} - {emp.nome}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        {/* Prévia de horários */}
        {horariosPrevistos.length > 0 && (
          <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-3.5">
            <p className="text-[11px] uppercase tracking-wider text-slate-400 mb-2">
              Horários programados no dia:
            </p>
            <div className="flex flex-wrap gap-2">
              {horariosPrevistos.map((h) => (
                <span
                  key={h}
                  className="rounded-lg border border-indigo-500/30 bg-indigo-500/15 px-2.5 py-1 text-xs font-mono font-semibold text-indigo-300"
                >
                  {h}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 px-4 py-2.5 text-xs font-semibold text-white transition cursor-pointer"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Salvar Configuração
          </button>

          <button
            type="button"
            disabled={triggering || config.executandoAgora}
            onClick={handleExecutarAgora}
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-600/20 hover:bg-emerald-600/30 disabled:opacity-50 px-4 py-2.5 text-xs font-semibold text-emerald-300 transition cursor-pointer"
          >
            {triggering || config.executandoAgora ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Play className="h-4 w-4" />
            )}
            Executar Agora
          </button>
        </div>
      </form>

      {/* Card de Status */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 flex flex-col justify-between space-y-5">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">Status da Rotina</h3>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                config.executandoAgora
                  ? 'bg-amber-500/20 text-amber-300'
                  : config.ativo
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-slate-800 text-slate-400'
              }`}
            >
              {config.executandoAgora ? 'Executando...' : config.ativo ? 'Agendada' : 'Inativa'}
            </span>
          </div>

          <div className="space-y-3 text-xs">
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
              <p className="text-slate-500 uppercase text-[10px] tracking-wider">Última Execução</p>
              <p className="text-slate-200 font-mono mt-1">{config.ultimaExecucao || 'Nunca executada'}</p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
              <p className="text-slate-500 uppercase text-[10px] tracking-wider">Resultado</p>
              <p className="text-slate-200 mt-1">{config.ultimoStatus}</p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
              <p className="text-slate-500 uppercase text-[10px] tracking-wider mb-2">
                Histórico ({(config.historico ?? []).length})
              </p>
              {(config.historico ?? []).length === 0 ? (
                <p className="text-slate-500 text-[11px]">Nenhuma execução registrada.</p>
              ) : (
                <ul className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                  {(config.historico ?? []).map((item, idx) => (
                    <li
                      key={`${idx}-${item}`}
                      className="rounded-lg border border-slate-800/80 bg-slate-900/70 px-2.5 py-1.5 font-mono text-[11px] text-slate-300 leading-snug"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={carregar}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 px-3 py-2 text-xs font-medium text-slate-200 transition cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Atualizar Status
          </button>
          <button
            type="button"
            disabled={config.executandoAgora}
            onClick={handleLimparLog}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 disabled:opacity-40 px-3 py-2 text-xs font-medium text-rose-300 transition cursor-pointer"
            title="Limpar log da última execução"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Limpar Log
          </button>
        </div>
      </div>
    </div>
  );
}
