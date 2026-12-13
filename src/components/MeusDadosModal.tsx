import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { X, User, Lock, Camera, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { authService } from '../services/authService';
import { STORAGE_KEYS } from '../services/api';
import { usuarioService, UsuarioModel } from '../services/usuarioService';

interface MeusDadosModalProps {
  open: boolean;
  idEmpresa: number;
  onClose: () => void;
  onUpdated: (nickname: string) => void;
}

export function MeusDadosModal({ open, idEmpresa, onClose, onUpdated }: MeusDadosModalProps) {
  const user = authService.getUser();
  const [registro, setRegistro] = useState<UsuarioModel | null>(null);
  const [nickname, setNickname] = useState(user?.nickname || '');
  const [username, setUsername] = useState(user?.username || '');
  const [password, setPassword] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (!open || !user) return;

    let active = true;
    setFeedback(null);
    setPassword('');
    setAvatarFile(null);
    setLoading(true);

    async function load() {
      try {
        const empresaBusca = user!.idEmpresa ?? idEmpresa;
        let lista = await usuarioService.buscarPorNome(empresaBusca, user!.username);
        if (lista.length === 0 && idEmpresa && idEmpresa !== empresaBusca) {
          lista = await usuarioService.buscarPorNome(idEmpresa, user!.username);
        }
        if (lista.length === 0 && empresaBusca !== 0) {
          lista = await usuarioService.buscarPorNome(0, user!.username);
        }
        if (!active) return;

        const found = lista.find((u) => u.id === user!.id) ?? lista[0] ?? {
          id: user!.id,
          username: user!.username,
          nickname: user!.nickname || '',
          password: '',
          idEmpresa: empresaBusca,
        };
        setRegistro(found);
        setNickname(found.nickname || '');
        setUsername(found.username || '');

        const blob = await usuarioService.getAvatar(empresaBusca, user!.username);
        if (active && blob) {
          setAvatarUrl(URL.createObjectURL(blob));
        }
      } catch {
        if (active) {
          setFeedback({ type: 'error', text: 'Não foi possível carregar seus dados.' });
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [open, idEmpresa]);

  if (!open) return null;

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarUrl(URL.createObjectURL(file));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFeedback(null);

    if (!nickname.trim() || !username.trim()) {
      setFeedback({ type: 'error', text: 'Preencha nome e login.' });
      return;
    }

    if (!registro) {
      setFeedback({ type: 'error', text: 'Registro do usuário não encontrado.' });
      return;
    }

    setSaving(true);
    try {
      const payload: UsuarioModel = {
        ...registro,
        nickname: nickname.trim(),
        username: username.trim(),
        password: password,
      };

      await usuarioService.atualizar(payload);

      if (avatarFile) {
        await usuarioService.setAvatar(registro.id, avatarFile);
      }

      const stored = authService.getUser();
      if (stored) {
        stored.nickname = payload.nickname;
        stored.username = payload.username;
        sessionStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(stored));
      }

      onUpdated(payload.nickname);
      setPassword('');
      setFeedback({ type: 'success', text: 'Seus dados foram alterados com sucesso.' });
    } catch {
      setFeedback({ type: 'error', text: 'Erro ao salvar alterações. Verifique os dados informados.' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <h2 className="text-base font-bold text-white">Meus Dados</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6">
          {loading ? (
            <div className="py-10 text-center text-sm text-slate-400">
              <Loader2 className="h-5 w-5 animate-spin mx-auto mb-2 text-indigo-400" />
              Carregando dados...
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Avatar */}
              <div className="flex items-center gap-4">
                <div className="h-16 w-16 rounded-full border border-slate-700 bg-slate-800 overflow-hidden flex items-center justify-center shrink-0">
                  {avatarUrl ? (
                    <img src={avatarUrl} alt="Avatar" className="h-full w-full object-cover" />
                  ) : (
                    <User className="h-7 w-7 text-slate-500" />
                  )}
                </div>
                <label className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 px-3.5 py-2 text-xs font-medium text-slate-200 cursor-pointer transition">
                  <Camera className="h-3.5 w-3.5" />
                  Alterar foto
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              </div>

              {feedback && (
                <div
                  className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
                    feedback.type === 'success'
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                      : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                  }`}
                >
                  {feedback.type === 'success' ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0" />
                  )}
                  <span>{feedback.text}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Nome / Apelido</label>
                <input
                  type="text"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3.5 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Login (Usuário)</label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3.5 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Nova Senha <span className="text-slate-500">(opcional)</span>
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Deixe em branco para manter a atual"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950/70 pl-9 pr-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 px-4 py-2 text-xs font-medium text-slate-300 transition cursor-pointer"
                >
                  Fechar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 px-4 py-2 text-xs font-semibold text-white transition cursor-pointer"
                >
                  {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Salvar Alterações
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
