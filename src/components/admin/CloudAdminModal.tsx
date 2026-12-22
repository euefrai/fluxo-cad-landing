import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Ban,
  Bell,
  Check,
  CheckCircle2,
  Clock,
  CloudUpload,
  Copy,
  Database,
  Download,
  Edit3,
  Gift,
  KeyRound,
  Link2Off,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Megaphone,
  MessageCircle,
  MessageSquarePlus,
  Monitor,
  Pin,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Shield,
  ShieldAlert,
  Trash2,
  TrendingUp,
  UserCheck,
  UserPlus,
  Users,
  Webhook,
  X,
} from 'lucide-react';
import type { CheckoutPublicSettings } from '@/components/checkout/LifetimeCheckoutModal';

interface LicenseFeatures {
  jarvis: boolean;
  exocad: boolean;
  pcSearch: boolean;
  ota: boolean;
}

interface UserDirectMessage {
  id: string;
  title: string;
  message: string;
  level: 'info' | 'warning' | 'success' | 'update';
  author?: string;
  createdAt: string;
  readAt?: string;
}

interface LicenseUser {
  id: string;
  licenseCode: string;
  accountType?: 'license' | 'flexx';
  flexxEmail?: string;
  hasActivePlan?: boolean;
  hasIssuedCode?: boolean;
  adminMessages?: UserDirectMessage[];
  name: string;
  email: string;
  phone: string;
  age: number | null;
  studioName: string;
  notes: string;
  planType?: string;
  accessType: 'lifetime' | 'temporary' | 'none';
  expiresAt: string;
  isExpired?: boolean;
  paymentStatus: string;
  features: LicenseFeatures;
  status: 'active' | 'banned_temp' | 'banned_perm';
  banReason: string;
  banUntil: string;
  boundMachineId: string;
  boundHostname: string;
  activatedAt: string;
  lastSeenAt: string;
  createdAt: string;
}

interface LicenseOrder {
  id: string;
  name: string;
  email: string;
  phone: string;
  studioName: string;
  planOption?: 'monthly' | 'annual' | 'lifetime';
  amount: number;
  paymentMethod: string;
  receiptNote: string;
  status: 'pending' | 'approved' | 'rejected';
  issuedLicenseCode: string;
  createdAt: string;
}

interface AuditLog {
  id: string;
  eventType: string;
  licenseCode: string;
  userName: string;
  hostname: string;
  machineId: string;
  ip: string;
  detail: string;
  createdAt: string;
}

interface AdminAccount {
  id: string;
  username: string;
  name: string;
  role: 'superadmin' | 'admin';
  active: boolean;
  isDefaultPassword: boolean;
  createdAt: string;
}

interface OtaRelease {
  releaseId: string;
  version: string;
  notes: string;
  publishedAt: string;
  publishedBy: string;
  sizeBytes: number;
  downloadUrl: string;
  storedLocally: boolean;
}

interface ConnectedClient {
  id: string;
  hostname: string;
  version: string;
  machineId: string;
  ip: string;
  connectedAt: string;
}

interface HealthSummary {
  storageMode: string;
  persistentCloudDb: boolean;
  webhookEnabled: boolean;
  connectedClients: number;
}

interface CloudAnnouncement {
  id: string;
  title: string;
  message: string;
  level: 'info' | 'update' | 'warning' | 'success';
  pinned?: boolean;
  author: string;
  createdAt: string;
}

type AdminTab = 'users' | 'orders' | 'announcements' | 'ota' | 'audit' | 'admins' | 'settings';

interface CloudAdminModalProps {
  open: boolean;
  onClose: () => void;
  onSettingsSynced?: (settings: CheckoutPublicSettings) => void;
}

const SESSION_KEY = 'fluxo_cloud_admin_token';

function formatBytes(n: number): string {
  if (!n || n <= 0) return 'Link externo';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

function parsePriceText(raw: string): number {
  const cleaned = String(raw || '')
    .replace(/[^\d.,]/g, '')
    .replace(/\.(?=.*\.)/g, '')
    .replace(',', '.');
  const num = Number(cleaned);
  return Number.isFinite(num) && num >= 0 ? Math.round(num * 100) / 100 : 0;
}

function formatPriceInput(val: number | undefined, fallback: number): string {
  const n = Number.isFinite(Number(val)) ? Number(val) : fallback;
  return Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ',');
}

function formatBrl(val: number): string {
  return (Number(val) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function getPlanLabel(opt?: string): string {
  if (opt === 'monthly') return 'Mensal (30d)';
  if (opt === 'annual') return 'Anual (365d)';
  return 'Vitalício';
}

type CloudPlanPreset = 'lifetime' | 'monthly' | 'annual' | 'temporary';
type CloudPlanCategory = 'vitalicio' | 'anual' | 'mensal' | 'momentaneo' | 'sem_plano';

function getUserCategory(u: LicenseUser): CloudPlanCategory {
  const pt = String(u.planType || '').toLowerCase();
  if (u.accessType === 'none' || pt === 'sem_plano' || u.paymentStatus === 'unpaid') return 'sem_plano';
  if (u.accessType !== 'temporary') return 'vitalicio';
  if (pt === 'anual') return 'anual';
  if (pt === 'mensal') return 'mensal';
  return 'momentaneo';
}

function getDaysLeft(u: LicenseUser): number | null {
  if (u.accessType !== 'temporary' || !u.expiresAt) return null;
  const ms = Date.parse(u.expiresAt);
  if (!Number.isFinite(ms)) return null;
  return Math.ceil((ms - Date.now()) / (24 * 60 * 60 * 1000));
}

function isUserExpiringSoon(u: LicenseUser): boolean {
  if (u.status !== 'active' || u.isExpired) return false;
  const d = getDaysLeft(u);
  return d !== null && d >= 0 && d <= 7;
}

function buildCloudWaUrl(phone: string, text: string): string {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  const full = digits.startsWith('55') ? digits : `55${digits}`;
  return `https://wa.me/${full}?text=${encodeURIComponent(text)}`;
}

function downloadCloudCsv(filename: string, headers: string[], rows: unknown[][]): void {
  const esc = (v: unknown) => {
    const s = String(v ?? '');
    return /[;"\r\n,]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [headers.map(esc).join(';'), ...rows.map((r) => r.map(esc).join(';'))];
  const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1200);
}

export function CloudAdminModal({ open, onClose, onSettingsSynced }: CloudAdminModalProps) {
  const [token, setToken] = useState<string>(() => sessionStorage.getItem(SESSION_KEY) || '');
  const [loginUser, setLoginUser] = useState('admin');
  const [loginPass, setLoginPass] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const [tab, setTab] = useState<AdminTab>('users');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [copiedId, setCopiedId] = useState('');
  const [announcements, setAnnouncements] = useState<CloudAnnouncement[]>([]);
  const [annTitle, setAnnTitle] = useState('');
  const [annMessage, setAnnMessage] = useState('');
  const [annLevel, setAnnLevel] = useState<'info' | 'update' | 'warning' | 'success'>('info');
  const [annPinned, setAnnPinned] = useState(false);
  const [savingAnn, setSavingAnn] = useState(false);

  const [users, setUsers] = useState<LicenseUser[]>([]);
  const [orders, setOrders] = useState<LicenseOrder[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [admins, setAdmins] = useState<AdminAccount[]>([]);
  const [otaReleases, setOtaReleases] = useState<OtaRelease[]>([]);
  const [connectedClients, setConnectedClients] = useState<ConnectedClient[]>([]);
  const [currentAdmin, setCurrentAdmin] = useState<AdminAccount | null>(null);
  const [isDefaultPassword, setIsDefaultPassword] = useState(false);
  const [health, setHealth] = useState<HealthSummary | null>(null);
  const [settings, setSettings] = useState<CheckoutPublicSettings>({
    planTitle: 'Fluxo CAD — Plano Vitalício',
    planSubtitle: '',
    monthlyEnabled: true,
    monthlyPrice: 97,
    monthlyTitle: 'Plano Mensal',
    annualEnabled: true,
    annualPrice: 897,
    annualTitle: 'Plano Anual',
    lifetimeEnabled: true,
    lifetimePrice: 497,
    pixKey: '',
    pixBeneficiary: 'VEXX Web — Fluxo CAD',
    supportWhatsapp: '5521980202308',
    installerUrl: '',
    installerVersion: '1.1.4',
  });
  const [monthlyPriceInput, setMonthlyPriceInput] = useState('97');
  const [annualPriceInput, setAnnualPriceInput] = useState('897');
  const [lifetimePriceInput, setLifetimePriceInput] = useState('497');

  // Search, Filters & User Create/Edit Modal
  const [search, setSearch] = useState('');
  const [userStatusFilter, setUserStatusFilter] = useState<
    'all' | 'flexx' | 'no_plan' | 'active' | 'waiting' | 'expiring' | 'expired' | 'banned'
  >('all');
  const [userPlanFilter, setUserPlanFilter] = useState<'all' | CloudPlanCategory>('all');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [orderSearch, setOrderSearch] = useState('');
  const [showUserForm, setShowUserForm] = useState(false);
  const [editingUser, setEditingUser] = useState<LicenseUser | null>(null);
  const [uForm, setUForm] = useState({
    name: '',
    email: '',
    phone: '',
    age: '',
    studioName: '',
    notes: '',
    planPreset: 'lifetime' as CloudPlanPreset,
    accessType: 'lifetime' as 'lifetime' | 'temporary',
    durationValue: '24',
    durationUnit: 'hours' as 'minutes' | 'hours' | 'days' | 'months',
    paymentStatus: 'paid',
    features: { jarvis: true, exocad: true, pcSearch: true, ota: true },
  });

  // Ban Modal
  const [banTarget, setBanTarget] = useState<LicenseUser | null>(null);
  const [banPermanent, setBanPermanent] = useState(false);
  const [banDuration, setBanDuration] = useState('7');
  const [banUnit, setBanUnit] = useState<'hours' | 'days' | 'months'>('days');
  const [banReason, setBanReason] = useState('');

  // Recado Direto & Ceder Código FCAD (Conta Flexx & Usuários)
  const [msgTarget, setMsgTarget] = useState<LicenseUser | null>(null);
  const [msgTitle, setMsgTitle] = useState('');
  const [msgBody, setMsgBody] = useState('');
  const [msgLevel, setMsgLevel] = useState<'info' | 'success' | 'warning' | 'update'>('info');
  const [savingMsg, setSavingMsg] = useState(false);

  const [grantTarget, setGrantTarget] = useState<LicenseUser | null>(null);
  const [grantPreset, setGrantPreset] = useState<'monthly' | 'annual' | 'lifetime' | 'temporary'>('monthly');
  const [grantActivateNow, setGrantActivateNow] = useState(true);
  const [grantSendNotice, setGrantSendNotice] = useState(true);
  const [grantNote, setGrantNote] = useState('');
  const [grantingCode, setGrantingCode] = useState(false);

  // OTA Publish Form
  const [otaVersion, setOtaVersion] = useState('');
  const [otaNotes, setOtaNotes] = useState('');
  const [otaDownloadUrl, setOtaDownloadUrl] = useState('');
  const [otaInstallerUrl, setOtaInstallerUrl] = useState('');
  const [otaBundleBase64, setOtaBundleBase64] = useState('');
  const [otaBundleName, setOtaBundleName] = useState('');
  const [publishingOta, setPublishingOta] = useState(false);

  // New Admin Form
  const [newAdmUsername, setNewAdmUsername] = useState('');
  const [newAdmName, setNewAdmName] = useState('');
  const [newAdmPassword, setNewAdmPassword] = useState('');
  const [newAdmRole, setNewAdmRole] = useState<'admin' | 'superadmin'>('admin');

  // Password Change Form
  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');

  const sseRef = useRef<EventSource | null>(null);

  const notify = (type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text });
    window.setTimeout(() => {
      setFeedback((cur) => (cur?.text === text ? null : cur));
    }, 5000);
  };

  const apiFetch = useCallback(
    async (path: string, opts: RequestInit = {}) => {
      const headers = new Headers(opts.headers || {});
      if (token) headers.set('X-Admin-Token', token);
      if (opts.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      const res = await fetch(path, { ...opts, headers });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401 && data?.adminAuthRequired) {
        sessionStorage.removeItem(SESSION_KEY);
        setToken('');
        throw new Error('Sessão expirada. Faça login novamente.');
      }
      if (!res.ok || data?.ok === false) {
        throw new Error(data?.error || `Erro HTTP ${res.status}`);
      }
      return data;
    },
    [token]
  );

  const loadAll = useCallback(
    async (silent = false) => {
      if (!token) return;
      if (!silent) setLoading(true);
      try {
        const data = await apiFetch('/api/admin/users');
        setUsers(data.users || []);
        setOrders(data.orders || []);
        setAuditLogs(data.auditLogs || []);
        setAnnouncements(data.announcements || []);
        setAdmins(data.admins || []);
        setOtaReleases(data.otaReleases || []);
        setConnectedClients(data.connectedClients || []);
        setCurrentAdmin(data.currentAdmin || null);
        setIsDefaultPassword(Boolean(data.isDefaultPassword));
        setHealth(data.health || null);
        if (data.settings) {
          const merged: CheckoutPublicSettings = {
            monthlyEnabled: true,
            monthlyPrice: 97,
            monthlyTitle: 'Plano Mensal',
            annualEnabled: true,
            annualPrice: 897,
            annualTitle: 'Plano Anual',
            lifetimeEnabled: true,
            ...data.settings,
          };
          setSettings(merged);
          setMonthlyPriceInput(formatPriceInput(merged.monthlyPrice, 97));
          setAnnualPriceInput(formatPriceInput(merged.annualPrice, 897));
          setLifetimePriceInput(formatPriceInput(merged.lifetimePrice, 497));
          onSettingsSynced?.(merged);
        }
      } catch (err) {
        if (!silent) {
          notify('err', err instanceof Error ? err.message : 'Erro ao carregar dados da nuvem.');
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [token, apiFetch, onSettingsSynced]
  );

  useEffect(() => {
    if (!open || !token) return;
    void loadAll(false);

    // Tempo real via SSE: qualquer outro Admin ou cliente conectado atualiza a tela automaticamente!
    const es = new EventSource(`/api/admin/events?token=${encodeURIComponent(token)}`);
    sseRef.current = es;
    const refreshSilent = () => {
      void loadAll(true);
    };
    es.addEventListener('license_changed', refreshSilent);
    es.addEventListener('ota_release', refreshSilent);
    es.addEventListener('ota_clients_changed', refreshSilent);
    es.addEventListener('settings_updated', refreshSilent);
    es.addEventListener('announcement_created', refreshSilent);
    es.addEventListener('announcement_deleted', refreshSilent);

    return () => {
      es.close();
      sseRef.current = null;
    };
  }, [open, token, loadAll]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: loginUser.trim(), password: loginPass }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok || !data.token) {
        throw new Error(data?.error || 'Credenciais incorretas.');
      }
      sessionStorage.setItem(SESSION_KEY, data.token);
      setToken(data.token);
      setLoginPass('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Falha ao autenticar.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/admin/auth/logout', {
        method: 'POST',
        headers: { 'X-Admin-Token': token },
      });
    } catch {
      // ignora
    }
    sessionStorage.removeItem(SESSION_KEY);
    setToken('');
    setCurrentAdmin(null);
  };

  const openCreateUser = () => {
    setEditingUser(null);
    setUForm({
      name: '',
      email: '',
      phone: '',
      age: '',
      studioName: '',
      notes: '',
      planPreset: 'lifetime',
      accessType: 'lifetime',
      durationValue: '24',
      durationUnit: 'hours',
      paymentStatus: 'paid',
      features: { jarvis: true, exocad: true, pcSearch: true, ota: true },
    });
    setShowUserForm(true);
  };

  const openEditUser = (u: LicenseUser) => {
    setEditingUser(u);
    const cat = getUserCategory(u);
    const preset: CloudPlanPreset =
      cat === 'vitalicio'
        ? 'lifetime'
        : cat === 'anual'
          ? 'annual'
          : cat === 'mensal'
            ? 'monthly'
            : 'temporary';
    setUForm({
      name: u.name || '',
      email: u.email || '',
      phone: u.phone || '',
      age: u.age ? String(u.age) : '',
      studioName: u.studioName || '',
      notes: u.notes || '',
      planPreset: preset,
      accessType: u.accessType === 'temporary' ? 'temporary' : 'lifetime',
      durationValue: preset === 'annual' ? '365' : preset === 'monthly' ? '30' : '24',
      durationUnit: preset === 'annual' || preset === 'monthly' ? 'days' : 'hours',
      paymentStatus: u.paymentStatus || 'paid',
      features: { ...u.features },
    });
    setShowUserForm(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const effectiveAccessType: 'lifetime' | 'temporary' =
        uForm.planPreset === 'lifetime' ? 'lifetime' : 'temporary';
      const effectivePlanType =
        uForm.planPreset === 'lifetime'
          ? 'vitalicio'
          : uForm.planPreset === 'monthly'
            ? 'mensal'
            : uForm.planPreset === 'annual'
              ? 'anual'
              : 'momentaneo';
      const payload = {
        name: uForm.name.trim(),
        email: uForm.email.trim(),
        phone: uForm.phone.trim(),
        age: uForm.age.trim() ? Number(uForm.age) : null,
        studioName: uForm.studioName.trim(),
        notes: uForm.notes.trim(),
        planType: effectivePlanType,
        accessType: effectiveAccessType,
        durationValue:
          effectiveAccessType === 'temporary' ? Number(uForm.durationValue) || 24 : undefined,
        durationUnit: effectiveAccessType === 'temporary' ? uForm.durationUnit : undefined,
        paymentStatus: uForm.paymentStatus,
        features: uForm.features,
      };
      if (editingUser) {
        await apiFetch(`/api/admin/users/${encodeURIComponent(editingUser.id)}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        notify('ok', `Usuário "${uForm.name}" atualizado na nuvem!`);
      } else {
        const res = await apiFetch('/api/admin/users', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        notify('ok', `Licença criada: ${res.user?.licenseCode}`);
      }
      setShowUserForm(false);
      await loadAll(true);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Erro ao salvar usuário.');
    }
  };

  const handleQuickRenewUser = async (
    u: LicenseUser,
    mode: 'monthly' | 'annual' | 'lifetime'
  ) => {
    const label =
      mode === 'monthly' ? '+30 dias (Mensal)' : mode === 'annual' ? '+365 dias (Anual)' : 'Vitalício';
    if (!window.confirm(`Aplicar renovação "${label}" para "${u.name}"?`)) return;
    try {
      const payload =
        mode === 'lifetime'
          ? { accessType: 'lifetime', planType: 'vitalicio', paymentStatus: 'paid' }
          : {
              accessType: 'temporary',
              renewDays: mode === 'annual' ? 365 : 30,
              planType: mode === 'annual' ? 'anual' : 'mensal',
              paymentStatus: 'paid',
            };
      await apiFetch(`/api/admin/users/${encodeURIComponent(u.id)}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      notify('ok', `"${u.name}" renovado (${label})!`);
      await loadAll(true);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Erro ao renovar licença.');
    }
  };

  const handleUnbind = async (u: LicenseUser) => {
    if (!window.confirm(`Desvincular o computador atual de "${u.name}"? Ele poderá ativar em outro PC.`)) {
      return;
    }
    try {
      await apiFetch(`/api/admin/users/${encodeURIComponent(u.id)}`, {
        method: 'PUT',
        body: JSON.stringify({ unbindMachine: true }),
      });
      notify('ok', `PC desvinculado de "${u.name}".`);
      await loadAll(true);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Erro ao desvincular PC.');
    }
  };

  const handleConfirmBan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!banTarget) return;
    try {
      await apiFetch(`/api/admin/users/${encodeURIComponent(banTarget.id)}/ban`, {
        method: 'POST',
        body: JSON.stringify({
          permanent: banPermanent,
          durationValue: Number(banDuration) || 7,
          durationUnit: banUnit,
          reason: banReason.trim(),
        }),
      });
      notify('ok', `Usuário "${banTarget.name}" bloqueado com sucesso.`);
      setBanTarget(null);
      setBanReason('');
      await loadAll(true);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Erro ao aplicar banimento.');
    }
  };

  const handleUnban = async (u: LicenseUser) => {
    try {
      await apiFetch(`/api/admin/users/${encodeURIComponent(u.id)}/unban`, { method: 'POST' });
      notify('ok', `Acesso reativado para "${u.name}".`);
      await loadAll(true);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Erro ao reativar.');
    }
  };

  const handleDeleteUser = async (u: LicenseUser) => {
    if (
      !window.confirm(
        `EXCLUIR PERMANENTEMENTE "${u.name}" (${u.licenseCode})? O código será revogado para sempre!`
      )
    ) {
      return;
    }
    try {
      await apiFetch(`/api/admin/users/${encodeURIComponent(u.id)}`, { method: 'DELETE' });
      notify('ok', `Conta "${u.name}" excluída permanentemente.`);
      await loadAll(true);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Erro ao excluir.');
    }
  };

  const handleSendDirectMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgTarget || !msgBody.trim() || savingMsg) return;
    setSavingMsg(true);
    try {
      const data = await apiFetch(`/api/admin/users/${encodeURIComponent(msgTarget.id)}/messages`, {
        method: 'POST',
        body: JSON.stringify({
          title: msgTitle.trim() || 'Recado do Administrador',
          message: msgBody.trim(),
          level: msgLevel,
        }),
      });
      notify('ok', `Recado enviado para ${msgTarget.name}!`);
      setMsgTitle('');
      setMsgBody('');
      if (data?.user) setMsgTarget(data.user as LicenseUser);
      await loadAll(true);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Erro ao enviar recado.');
    } finally {
      setSavingMsg(false);
    }
  };

  const handleDeleteDirectMessage = async (userId: string, messageId: string) => {
    try {
      const data = await apiFetch(
        `/api/admin/users/${encodeURIComponent(userId)}/messages/${encodeURIComponent(messageId)}`,
        { method: 'DELETE' }
      );
      if (data?.user) setMsgTarget(data.user as LicenseUser);
      await loadAll(true);
      notify('ok', 'Recado removido.');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Erro ao remover recado.');
    }
  };

  const handleConfirmGrantCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!grantTarget || grantingCode) return;
    setGrantingCode(true);
    try {
      const data = await apiFetch(`/api/admin/users/${encodeURIComponent(grantTarget.id)}/grant-code`, {
        method: 'POST',
        body: JSON.stringify({
          planPreset: grantPreset,
          activateImmediately: grantActivateNow,
          sendNotice: grantSendNotice,
          note: grantNote.trim(),
        }),
      });
      const code = String(data?.code || '');
      if (code) copyText(code, `grant-${grantTarget.id}`);
      notify(
        'ok',
        `Código ${code} cedido para ${grantTarget.name}${grantActivateNow ? ' e plano ativado na hora!' : ' (aguardando resgate).'}`
      );
      setGrantTarget(null);
      setGrantNote('');
      await loadAll(true);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Erro ao ceder código.');
    } finally {
      setGrantingCode(false);
    }
  };

  const handleApproveOrder = async (o: LicenseOrder) => {
    try {
      const res = await apiFetch(`/api/admin/orders/${encodeURIComponent(o.id)}/approve`, {
        method: 'POST',
      });
      notify('ok', `PIX aprovado! Código emitido: ${res.user?.licenseCode}`);
      await loadAll(true);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Erro ao aprovar pedido.');
    }
  };

  const handleRejectOrder = async (o: LicenseOrder) => {
    try {
      await apiFetch(`/api/admin/orders/${encodeURIComponent(o.id)}/reject`, { method: 'POST' });
      notify('ok', 'Pedido recusado.');
      await loadAll(true);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Erro ao recusar.');
    }
  };

  const handleDeleteOrder = async (o: LicenseOrder) => {
    try {
      await apiFetch(`/api/admin/orders/${encodeURIComponent(o.id)}`, { method: 'DELETE' });
      await loadAll(true);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Erro ao remover pedido.');
    }
  };

  const handleSelectBundleFile = (file: File | null) => {
    if (!file) {
      setOtaBundleBase64('');
      setOtaBundleName('');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const raw = String(reader.result || '');
      const base64 = raw.includes(',') ? raw.split(',')[1] : raw;
      setOtaBundleBase64(base64);
      setOtaBundleName(file.name);
    };
    reader.readAsDataURL(file);
  };

  const handlePublishOta = async (e: React.FormEvent) => {
    e.preventDefault();
    setPublishingOta(true);
    try {
      const res = await apiFetch('/api/admin/ota/publish', {
        method: 'POST',
        body: JSON.stringify({
          version: otaVersion.trim(),
          notes: otaNotes.trim(),
          downloadUrl: otaDownloadUrl.trim(),
          bundleBase64: otaBundleBase64,
          installerUrl: otaInstallerUrl.trim(),
        }),
      });
      notify(
        'ok',
        `Atualização v${res.manifest?.version} publicada! ${res.notifiedClients || 0} PC(s) notificado(s) em tempo real.`
      );
      setOtaVersion('');
      setOtaNotes('');
      setOtaDownloadUrl('');
      setOtaBundleBase64('');
      setOtaBundleName('');
      await loadAll(true);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Erro ao publicar OTA.');
    } finally {
      setPublishingOta(false);
    }
  };

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/accounts', {
        method: 'POST',
        body: JSON.stringify({
          username: newAdmUsername.trim(),
          name: newAdmName.trim(),
          password: newAdmPassword,
          role: newAdmRole,
        }),
      });
      notify('ok', `Administrador "${newAdmUsername}" criado! Já pode acessar e gerenciar em sincronia.`);
      setNewAdmUsername('');
      setNewAdmName('');
      setNewAdmPassword('');
      await loadAll(true);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Erro ao criar admin.');
    }
  };

  const handleDeleteAdmin = async (a: AdminAccount) => {
    if (!window.confirm(`Remover o administrador "${a.name}" (${a.username})?`)) return;
    try {
      await apiFetch(`/api/admin/accounts/${encodeURIComponent(a.id)}`, { method: 'DELETE' });
      notify('ok', 'Administrador removido.');
      await loadAll(true);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Erro ao remover admin.');
    }
  };

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annMessage.trim()) return;
    setSavingAnn(true);
    try {
      await apiFetch('/api/admin/announcements', {
        method: 'POST',
        body: JSON.stringify({
          title: annTitle.trim(),
          message: annMessage.trim(),
          level: annLevel,
          pinned: annPinned,
        }),
      });
      setAnnTitle('');
      setAnnMessage('');
      setAnnLevel('info');
      setAnnPinned(false);
      notify('ok', 'Aviso publicado nos Lembretes de todos os usuários conectados!');
      await loadAll(true);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Erro ao publicar aviso.');
    } finally {
      setSavingAnn(false);
    }
  };

  const handleDeleteAnnouncement = async (a: CloudAnnouncement) => {
    if (!window.confirm(`Remover o aviso "${a.title}" dos Lembretes?`)) return;
    try {
      await apiFetch(`/api/admin/announcements/${encodeURIComponent(a.id)}`, { method: 'DELETE' });
      notify('ok', 'Aviso removido dos Lembretes.');
      await loadAll(true);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Erro ao excluir aviso.');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload: CheckoutPublicSettings = {
        ...settings,
        monthlyPrice: parsePriceText(monthlyPriceInput),
        annualPrice: parsePriceText(annualPriceInput),
        lifetimePrice: parsePriceText(lifetimePriceInput),
      };
      const res = await apiFetch('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      if (res.settings) {
        setSettings(res.settings);
        setMonthlyPriceInput(formatPriceInput(res.settings.monthlyPrice, 97));
        setAnnualPriceInput(formatPriceInput(res.settings.annualPrice, 897));
        setLifetimePriceInput(formatPriceInput(res.settings.lifetimePrice, 497));
        onSettingsSynced?.(res.settings);
      }
      notify('ok', 'Preços (Mensal, Anual e Vitalício) e configurações salvos na Landing Page!');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Erro ao salvar configurações.');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/auth/password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword: curPw, newPassword: newPw }),
      });
      setCurPw('');
      setNewPw('');
      setIsDefaultPassword(false);
      notify('ok', 'Sua senha de administrador foi alterada com sucesso!');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Erro ao alterar senha.');
    }
  };

  const handleClearAudit = async () => {
    if (!window.confirm('Limpar todo o histórico de auditoria?')) return;
    try {
      await apiFetch('/api/admin/audit', { method: 'DELETE' });
      await loadAll(true);
      notify('ok', 'Logs de auditoria limpos.');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Erro ao limpar logs.');
    }
  };

  const copyText = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(''), 1800);
    } catch {
      // ignora
    }
  };

  const cloudStats = useMemo(() => {
    const activeBound = users.filter((u) => u.status === 'active' && !u.isExpired && Boolean(u.boundMachineId)).length;
    const expiringSoon = users.filter((u) => isUserExpiringSoon(u)).length;
    const expired = users.filter((u) => u.status === 'active' && Boolean(u.isExpired)).length;
    const approvedOrders = orders.filter((o) => o.status === 'approved');
    const approvedRevenue = approvedOrders.reduce((s, o) => s + (Number(o.amount) || 0), 0);
    const pendingRevenue = orders
      .filter((o) => o.status === 'pending')
      .reduce((s, o) => s + (Number(o.amount) || 0), 0);
    let activeMensal = 0;
    let activeAnual = 0;
    for (const u of users) {
      if (u.status !== 'active' || u.isExpired) continue;
      const cat = getUserCategory(u);
      if (cat === 'mensal') activeMensal += 1;
      else if (cat === 'anual') activeAnual += 1;
    }
    const mrr =
      activeMensal * (Number(settings.monthlyPrice) || 97) +
      activeAnual * ((Number(settings.annualPrice) || 897) / 12);
    return { activeBound, expiringSoon, expired, approvedRevenue, pendingRevenue, mrr };
  }, [users, orders, settings.monthlyPrice, settings.annualPrice]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      const isNoPlan = getUserCategory(u) === 'sem_plano';
      if (userStatusFilter === 'flexx' && u.accountType !== 'flexx') return false;
      if (userStatusFilter === 'no_plan' && !isNoPlan) return false;
      if (userStatusFilter === 'active' && !(u.status === 'active' && !isNoPlan && !u.isExpired && Boolean(u.boundMachineId))) {
        return false;
      }
      if (userStatusFilter === 'waiting' && !(u.status === 'active' && !isNoPlan && !u.isExpired && !u.boundMachineId)) {
        return false;
      }
      if (userStatusFilter === 'expiring' && !isUserExpiringSoon(u)) return false;
      if (userStatusFilter === 'expired' && !(u.status === 'active' && Boolean(u.isExpired))) return false;
      if (userStatusFilter === 'banned' && u.status === 'active') return false;
      if (userPlanFilter !== 'all' && getUserCategory(u) !== userPlanFilter) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        (u.licenseCode || '').toLowerCase().includes(q) ||
        (u.flexxEmail || '').toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.phone.toLowerCase().includes(q) ||
        u.studioName.toLowerCase().includes(q) ||
        u.boundHostname.toLowerCase().includes(q)
      );
    });
  }, [users, search, userStatusFilter, userPlanFilter]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderStatusFilter !== 'all' && o.status !== orderStatusFilter) return false;
      if (!q) return true;
      return (
        o.name.toLowerCase().includes(q) ||
        o.email.toLowerCase().includes(q) ||
        o.phone.toLowerCase().includes(q) ||
        o.studioName.toLowerCase().includes(q) ||
        o.receiptNote.toLowerCase().includes(q) ||
        o.issuedLicenseCode.toLowerCase().includes(q)
      );
    });
  }, [orders, orderStatusFilter, orderSearch]);

  const pendingOrdersCount = orders.filter((o) => o.status === 'pending').length;

  if (!open) return null;

  const originUrl = typeof window !== 'undefined' ? window.location.origin : '';

  return (
    <div
      className="fixed inset-0 z-50 bg-[#081619]/85 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-6xl max-h-[94vh] rounded-3xl bg-[#FAF9F6] border border-[#DCDAD1] shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="bg-[#0D2B30] text-white px-5 py-4 flex items-center justify-between gap-4 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#15454B] border border-[#D4B07A]/40 flex items-center justify-center">
              <Shield className="w-5 h-5 text-[#D4B07A]" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-bold text-base sm:text-lg">Central na Nuvem — Painel Admin</h2>
                {token && (
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-mono-tech uppercase px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/30">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Sincronizado · {connectedClients.length} PC(s) online
                  </span>
                )}
                {health && (
                  <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-mono-tech px-2 py-0.5 rounded-full bg-white/10 text-[#D4B07A]">
                    <Database className="w-3 h-3" />
                    {health.persistentCloudDb ? 'PostgreSQL Nuvem' : 'Disco Local'}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#9AB6BA]">
                {currentAdmin
                  ? `Logado como ${currentAdmin.name} (@${currentAdmin.username}) · Alterações sincronizam em tempo real com todos os Admins e PCs`
                  : 'Acesso restrito a administradores autorizados da Central Fluxo CAD'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {token && (
              <>
                <button
                  type="button"
                  onClick={() => loadAll(false)}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
                  title="Atualizar dados"
                >
                  <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-red-500/80 text-white text-xs font-semibold transition cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sair
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
              aria-label="Fechar painel admin"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Autenticação */}
        {!token ? (
          <div className="p-8 flex items-center justify-center flex-1 overflow-y-auto">
            <form
              onSubmit={handleLogin}
              className="w-full max-w-md rounded-2xl bg-white border border-[#E4E2DA] p-6 space-y-4 shadow-sm"
            >
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-[#0D2B30] text-[#D4B07A] flex items-center justify-center">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-lg text-[#102027]">Entrar na Central Nuvem</h3>
                  <p className="text-xs text-[#52626B]">
                    Multi-Admin sincronizado com Landing Page, Licenças e OTA
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#31424B] mb-1">
                  Usuário Admin (opcional)
                </label>
                <input
                  type="text"
                  value={loginUser}
                  onChange={(e) => setLoginUser(e.target.value)}
                  placeholder="admin"
                  className="w-full rounded-xl border border-[#DCDAD1] px-3.5 py-2.5 text-sm text-[#102027] focus:outline-none focus:border-[#0D5C63]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#31424B] mb-1">
                  Senha de Administrador *
                </label>
                <input
                  type="password"
                  required
                  autoFocus
                  value={loginPass}
                  onChange={(e) => setLoginPass(e.target.value)}
                  placeholder="Digite sua senha mestra"
                  className="w-full rounded-xl border border-[#DCDAD1] px-3.5 py-2.5 text-sm text-[#102027] focus:outline-none focus:border-[#0D5C63]"
                />
              </div>

              {authError && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700 font-medium">
                  {authError}
                </div>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#0D5C63] hover:bg-[#094146] text-white font-bold text-sm transition cursor-pointer"
              >
                {authLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
                {authLoading ? 'Autenticando...' : 'Acessar Painel Admin'}
              </button>
            </form>
          </div>
        ) : (
          <>
            {/* Navigation Tabs */}
            <div className="bg-white border-b border-[#E4E2DA] px-4 py-2.5 flex items-center gap-1.5 overflow-x-auto flex-shrink-0">
              {[
                { id: 'users' as AdminTab, label: `Usuários (${users.length})`, icon: Users },
                {
                  id: 'orders' as AdminTab,
                  label: `Pedidos PIX${pendingOrdersCount > 0 ? ` (${pendingOrdersCount})` : ''}`,
                  icon: KeyRound,
                  highlight: pendingOrdersCount > 0,
                },
                {
                  id: 'announcements' as AdminTab,
                  label: `Avisos (${announcements.length})`,
                  icon: Megaphone,
                },
                {
                  id: 'ota' as AdminTab,
                  label: `OTA & .exe (${otaReleases.length})`,
                  icon: CloudUpload,
                },
                { id: 'audit' as AdminTab, label: `Anti-Pirataria (${auditLogs.length})`, icon: ShieldAlert },
                { id: 'admins' as AdminTab, label: `Admins (${admins.length})`, icon: UserCheck },
                { id: 'settings' as AdminTab, label: 'Preços, PIX & Webhook', icon: Settings },
              ].map((t) => {
                const Icon = t.icon;
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                      active
                        ? 'bg-[#0D2B30] text-white'
                        : t.highlight
                          ? 'bg-amber-100 text-amber-900 hover:bg-amber-200'
                          : 'text-[#52626B] hover:bg-[#F4F3EE]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {t.label}
                  </button>
                );
              })}
            </div>

            {/* Feedback & Default Password Warning */}
            {isDefaultPassword && (
              <div className="bg-amber-50 border-b border-amber-200 px-5 py-2 text-xs text-amber-900 flex items-center justify-between gap-2 flex-shrink-0">
                <span>
                  <strong>Atenção de segurança:</strong> você está usando a senha padrão inicial.
                  Altere na aba <strong>Config & Webhook</strong> ou defina{' '}
                  <code className="font-mono-tech">ADMIN_MASTER_PASSWORD</code> no Render.
                </span>
                <button
                  type="button"
                  onClick={() => setTab('settings')}
                  className="underline font-bold cursor-pointer whitespace-nowrap"
                >
                  Alterar agora
                </button>
              </div>
            )}

            {feedback && (
              <div
                className={`px-5 py-2.5 text-xs font-semibold flex items-center justify-between flex-shrink-0 ${
                  feedback.type === 'ok'
                    ? 'bg-emerald-50 text-emerald-800 border-b border-emerald-200'
                    : 'bg-red-50 text-red-800 border-b border-red-200'
                }`}
              >
                <span>{feedback.text}</span>
                <button type="button" onClick={() => setFeedback(null)} className="cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Main Scrollable Content */}
            <div className="p-5 overflow-y-auto flex-1 space-y-5">
              {/* KPI Strip Executivo Nuvem */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setTab('users');
                    setUserStatusFilter('active');
                  }}
                  className="text-left rounded-xl bg-white border border-[#E4E2DA] hover:border-[#0D5C63] p-3 transition cursor-pointer"
                >
                  <div className="text-[10px] font-bold uppercase text-[#637680]">Ativos em PCs</div>
                  <div className="text-lg font-extrabold text-[#102027] tabular-nums">
                    {cloudStats.activeBound}{' '}
                    <span className="text-xs font-medium text-[#637680]">/ {users.length}</span>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTab('users');
                    setUserStatusFilter(cloudStats.expiringSoon > 0 ? 'expiring' : 'expired');
                  }}
                  className="text-left rounded-xl bg-white border border-[#E4E2DA] hover:border-amber-400 p-3 transition cursor-pointer"
                >
                  <div className="text-[10px] font-bold uppercase text-amber-700">Expirando / Expir.</div>
                  <div className="text-lg font-extrabold text-amber-700 tabular-nums">
                    {cloudStats.expiringSoon}
                    <span className="text-xs font-medium text-[#637680]"> / {cloudStats.expired}</span>
                  </div>
                </button>
                <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3">
                  <div className="text-[10px] font-bold uppercase text-emerald-700 flex items-center gap-1">
                    <TrendingUp className="w-3 h-3" /> Receita PIX
                  </div>
                  <div className="text-lg font-extrabold text-emerald-800 tabular-nums">
                    {formatBrl(cloudStats.approvedRevenue)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setTab('orders');
                    setOrderStatusFilter('pending');
                  }}
                  className="text-left rounded-xl bg-amber-50/70 border border-amber-200 hover:border-amber-400 p-3 transition cursor-pointer"
                >
                  <div className="text-[10px] font-bold uppercase text-amber-800">PIX a Aprovar</div>
                  <div className="text-lg font-extrabold text-amber-800 tabular-nums">
                    {formatBrl(cloudStats.pendingRevenue)}
                  </div>
                </button>
                <div className="rounded-xl bg-white border border-[#E4E2DA] p-3">
                  <div className="text-[10px] font-bold uppercase text-[#0D5C63]">MRR Estimado</div>
                  <div className="text-lg font-extrabold text-[#0D2B30] tabular-nums">
                    {formatBrl(cloudStats.mrr)}
                  </div>
                </div>
              </div>

              {/* TAB 1: USERS */}
              {tab === 'users' && (
                <div className="space-y-4">
                  <div className="rounded-2xl bg-white border border-[#E4E2DA] p-3.5 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="relative flex-1 max-w-md">
                        <Search className="w-4 h-4 text-[#637680] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                          placeholder="Buscar por nome, código FCAD-..., email, WhatsApp ou PC..."
                          className="w-full rounded-xl bg-[#FAF9F6] border border-[#DCDAD1] pl-10 pr-3.5 py-2 text-xs text-[#102027] focus:outline-none focus:border-[#0D5C63]"
                        />
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            downloadCloudCsv(
                              `fluxo-cad-nuvem-usuarios-${new Date().toISOString().slice(0, 10)}.csv`,
                              ['Nome', 'Codigo', 'Plano', 'Status', 'Validade', 'Email', 'WhatsApp', 'Estudio', 'PC'],
                              filteredUsers.map((u) => [
                                u.name,
                                u.licenseCode,
                                getUserCategory(u),
                                u.isExpired ? 'expirado' : u.status,
                                u.expiresAt ? new Date(u.expiresAt).toLocaleString('pt-BR') : 'Vitalicio',
                                u.email,
                                u.phone,
                                u.studioName,
                                u.boundHostname || 'Aguardando',
                              ])
                            );
                            notify('ok', `${filteredUsers.length} usuário(s) exportado(s) para CSV.`);
                          }}
                          disabled={filteredUsers.length === 0}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FAF9F6] hover:bg-[#EFECE4] border border-[#DCDAD1] text-[#102027] font-semibold text-xs cursor-pointer disabled:opacity-50"
                        >
                          <Download className="w-3.5 h-3.5" />
                          CSV ({filteredUsers.length})
                        </button>
                        <button
                          type="button"
                          onClick={openCreateUser}
                          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#0D5C63] hover:bg-[#094146] text-white font-semibold text-xs transition cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                          Criar Usuário / Conceder Código
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-[#ECEAE3]">
                      <div className="flex flex-wrap items-center gap-1">
                        {(
                          [
                            ['all', 'Todos'],
                            ['flexx', `Conta Flexx (${users.filter((x) => x.accountType === 'flexx').length})`],
                            ['no_plan', `Sem Plano (${users.filter((x) => getUserCategory(x) === 'sem_plano').length})`],
                            ['active', 'Ativos'],
                            ['waiting', 'Não ativados'],
                            ['expiring', `Expirando ≤7d (${cloudStats.expiringSoon})`],
                            ['expired', `Expirados (${cloudStats.expired})`],
                            ['banned', 'Banidos'],
                          ] as const
                        ).map(([k, label]) => (
                          <button
                            key={k}
                            type="button"
                            onClick={() => setUserStatusFilter(k)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                              userStatusFilter === k
                                ? 'bg-[#0D5C63] text-white'
                                : 'bg-[#FAF9F6] border border-[#E4E2DA] text-[#52626B] hover:bg-[#EFECE4]'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                      <div className="flex flex-wrap items-center gap-1">
                        {(
                          [
                            ['all', 'Todos Planos'],
                            ['sem_plano', 'Sem Plano'],
                            ['vitalicio', 'Vitalício'],
                            ['anual', 'Anual'],
                            ['mensal', 'Mensal'],
                            ['momentaneo', 'Momentâneo'],
                          ] as const
                        ).map(([k, label]) => (
                          <button
                            key={k}
                            type="button"
                            onClick={() => setUserPlanFilter(k)}
                            className={`px-2 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                              userPlanFilter === k
                                ? 'bg-[#0D2B30] text-white'
                                : 'bg-white border border-[#E4E2DA] text-[#52626B] hover:bg-[#FAF9F6]'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {filteredUsers.length === 0 ? (
                    <div className="rounded-2xl bg-white border border-[#E4E2DA] p-8 text-center text-sm text-[#637680]">
                      Nenhum usuário cadastrado na Central Nuvem ainda.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredUsers.map((u) => (
                        <div
                          key={u.id}
                          className="rounded-2xl bg-white border border-[#E4E2DA] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                        >
                          <div className="space-y-1.5 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-sm text-[#102027]">{u.name}</span>
                              {u.accountType === 'flexx' && (
                                <button
                                  type="button"
                                  onClick={() => copyText(u.flexxEmail || u.email || '', `flexx-${u.id}`)}
                                  className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-800 cursor-pointer"
                                  title="Copiar Conta Flexx"
                                >
                                  <Mail className="w-3 h-3" />
                                  {u.flexxEmail || 'Conta Flexx'}
                                </button>
                              )}
                              {u.licenseCode && (
                                <button
                                  type="button"
                                  onClick={() => copyText(u.licenseCode, u.id)}
                                  className="inline-flex items-center gap-1 font-mono-tech text-xs px-2 py-0.5 rounded-lg bg-[#0D2B30] text-[#D4B07A] font-bold cursor-pointer"
                                  title="Copiar código único"
                                >
                                  {u.licenseCode}
                                  {copiedId === u.id ? (
                                    <Check className="w-3 h-3 text-emerald-300" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                </button>
                              )}
                              <span
                                className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                                  u.status === 'banned_perm'
                                    ? 'bg-red-100 text-red-700'
                                    : u.status === 'banned_temp'
                                      ? 'bg-amber-100 text-amber-800'
                                      : getUserCategory(u) === 'sem_plano'
                                        ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                        : u.isExpired
                                          ? 'bg-slate-200 text-slate-700'
                                          : 'bg-emerald-100 text-emerald-800'
                                }`}
                              >
                                {u.status === 'banned_perm'
                                  ? 'Banido Permanente'
                                  : u.status === 'banned_temp'
                                    ? `Suspenso até ${new Date(u.banUntil).toLocaleString('pt-BR')}`
                                    : getUserCategory(u) === 'sem_plano'
                                      ? 'Sem Plano (Somente Navegação)'
                                      : u.isExpired
                                        ? `${u.planType === 'mensal' ? 'Mensal' : u.planType === 'anual' ? 'Anual' : 'Momentâneo'} Expirado`
                                        : u.accessType === 'temporary'
                                          ? `${u.planType === 'mensal' ? 'Mensal' : u.planType === 'anual' ? 'Anual' : 'Momentâneo'} até ${new Date(u.expiresAt).toLocaleString('pt-BR')}`
                                          : 'Vitalício Ativo'}
                              </span>
                            </div>

                            <div className="text-xs text-[#52626B] flex flex-wrap gap-x-4 gap-y-1">
                              {u.email && <span>E-mail: {u.email}</span>}
                              {u.phone && <span>Tel: {u.phone}</span>}
                              {u.age && <span>Idade: {u.age}</span>}
                              {u.studioName && <span>Estúdio: {u.studioName}</span>}
                            </div>

                            <div className="text-[11px] text-[#637680] flex flex-wrap items-center gap-x-3 gap-y-1">
                              <span>
                                PC vinculado:{' '}
                                <strong className="text-[#102027]">
                                  {u.boundMachineId
                                    ? `${u.boundHostname || 'Windows'} (${u.boundMachineId.slice(0, 10)}...)`
                                    : 'Aguardando 1ª ativação'}
                                </strong>
                              </span>
                              <span>
                                Módulos:{' '}
                                {[
                                  u.features.jarvis && 'Fluxo AI',
                                  u.features.exocad && 'Exocad',
                                  u.features.pcSearch && 'PC',
                                  u.features.ota && 'OTA',
                                ]
                                  .filter(Boolean)
                                  .join(' · ') || 'Básico'}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 flex-wrap flex-shrink-0">
                            {(u.accessType === 'temporary' || getUserCategory(u) === 'sem_plano') && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleQuickRenewUser(u, 'monthly')}
                                  className="px-2 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-800 text-[11px] font-bold cursor-pointer"
                                  title="Ativar / Adicionar +30 dias"
                                >
                                  +30d
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleQuickRenewUser(u, 'annual')}
                                  className="px-2 py-1.5 rounded-lg bg-violet-50 hover:bg-violet-100 text-violet-800 text-[11px] font-bold cursor-pointer"
                                  title="Ativar / Adicionar +1 ano"
                                >
                                  +1 ano
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleQuickRenewUser(u, 'lifetime')}
                                  className="px-2 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-bold cursor-pointer"
                                  title="Promover para Vitalício"
                                >
                                  Vitalício
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setMsgTarget(u);
                                setMsgTitle('');
                                setMsgBody('');
                                setMsgLevel('info');
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-xs font-semibold cursor-pointer"
                              title="Enviar recado direto para o app desta conta"
                            >
                              <MessageSquarePlus className="w-3.5 h-3.5" />
                              Recado{(u.adminMessages || []).length > 0 ? ` (${(u.adminMessages || []).length})` : ''}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setGrantTarget(u);
                                setGrantPreset('monthly');
                                setGrantActivateNow(true);
                                setGrantSendNotice(true);
                                setGrantNote('');
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold cursor-pointer"
                              title="Ceder código FCAD- para esta conta"
                            >
                              <Gift className="w-3.5 h-3.5" />
                              Ceder Código
                            </button>
                            {u.phone && (
                              <a
                                href={buildCloudWaUrl(
                                  u.phone,
                                  `Olá ${u.name}! Seu acesso ao Fluxo CAD (${u.accessType === 'temporary' ? (u.planType === 'anual' ? 'Plano Anual' : u.planType === 'mensal' ? 'Plano Mensal' : 'Acesso Temporário') : 'Plano Vitalício'}) foi liberado.\n\nCódigo único:\n*${u.licenseCode}*${u.accessType === 'temporary' && u.expiresAt ? `\nValidade: até ${new Date(u.expiresAt).toLocaleString('pt-BR')}.` : ''}`
                                )}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold"
                                title="Enviar código via WhatsApp"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                WhatsApp
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => openEditUser(u)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F4F3EE] hover:bg-[#E8E6DD] text-[#102027] text-xs font-semibold cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              Editar
                            </button>
                            {u.boundMachineId && (
                              <button
                                type="button"
                                onClick={() => handleUnbind(u)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-800 text-xs font-semibold cursor-pointer"
                              >
                                <Link2Off className="w-3.5 h-3.5" />
                                Desvincular PC
                              </button>
                            )}
                            {u.status === 'active' ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setBanTarget(u);
                                  setBanPermanent(false);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold cursor-pointer"
                              >
                                <Ban className="w-3.5 h-3.5" />
                                Banir
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleUnban(u)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Reativar
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDeleteUser(u)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Excluir
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: ORDERS PIX */}
              {tab === 'orders' && (
                <div className="space-y-3">
                  <div className="rounded-2xl bg-white border border-[#E4E2DA] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="relative flex-1 max-w-md">
                      <Search className="w-4 h-4 text-[#637680] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={orderSearch}
                        onChange={(e) => setOrderSearch(e.target.value)}
                        placeholder="Buscar pedido por nome, WhatsApp, e-mail ou observação..."
                        className="w-full rounded-xl bg-[#FAF9F6] border border-[#DCDAD1] pl-10 pr-3.5 py-2 text-xs text-[#102027] focus:outline-none focus:border-[#0D5C63]"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          ['all', `Todos (${orders.length})`],
                          ['pending', `Pendentes (${pendingOrdersCount})`],
                          ['approved', 'Aprovados'],
                          ['rejected', 'Recusados'],
                        ] as const
                      ).map(([k, label]) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => setOrderStatusFilter(k)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                            orderStatusFilter === k
                              ? 'bg-[#0D2B30] text-white'
                              : 'bg-[#FAF9F6] border border-[#E4E2DA] text-[#52626B]'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          downloadCloudCsv(
                            `fluxo-cad-nuvem-pedidos-${new Date().toISOString().slice(0, 10)}.csv`,
                            ['ID', 'Data', 'Nome', 'Plano', 'Valor', 'Status', 'Codigo', 'WhatsApp', 'Email', 'Obs'],
                            filteredOrders.map((o) => [
                              o.id,
                              new Date(o.createdAt).toLocaleString('pt-BR'),
                              o.name,
                              getPlanLabel(o.planOption),
                              Number(o.amount || 0).toFixed(2).replace('.', ','),
                              o.status,
                              o.issuedLicenseCode,
                              o.phone,
                              o.email,
                              o.receiptNote,
                            ])
                          );
                          notify('ok', `${filteredOrders.length} pedido(s) exportado(s) para CSV.`);
                        }}
                        disabled={filteredOrders.length === 0}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FAF9F6] border border-[#DCDAD1] text-[#102027] text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                      >
                        <Download className="w-3 h-3" /> CSV
                      </button>
                    </div>
                  </div>
                  {filteredOrders.length === 0 ? (
                    <div className="rounded-2xl bg-white border border-[#E4E2DA] p-8 text-center text-sm text-[#637680]">
                      Nenhuma solicitação de pagamento encontrada.
                    </div>
                  ) : (
                    filteredOrders.map((o) => (
                      <div
                        key={o.id}
                        className="rounded-2xl bg-white border border-[#E4E2DA] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-sm text-[#102027]">{o.name}</span>
                            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-md bg-[#E7F3F2] text-[#0D5C63]">
                              {getPlanLabel(o.planOption)}
                            </span>
                            <span className="font-mono-tech text-xs font-bold text-[#0D5C63]">
                              {formatBrl(Number(o.amount || 0))}
                            </span>
                            <span
                              className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                                o.status === 'approved'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : o.status === 'rejected'
                                    ? 'bg-red-100 text-red-700'
                                    : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {o.status === 'approved'
                                ? 'Aprovado'
                                : o.status === 'rejected'
                                  ? 'Recusado'
                                  : 'Aguardando PIX'}
                            </span>
                          </div>
                          <div className="text-xs text-[#52626B] flex flex-wrap gap-x-3">
                            {o.phone && <span>WhatsApp: {o.phone}</span>}
                            {o.email && <span>E-mail: {o.email}</span>}
                            {o.studioName && <span>Lab: {o.studioName}</span>}
                          </div>
                          {o.receiptNote && (
                            <div className="text-[11px] text-[#637680]">Obs: {o.receiptNote}</div>
                          )}
                          {o.issuedLicenseCode && (
                            <div className="pt-1 flex items-center gap-2">
                              <span className="font-mono-tech text-xs font-bold px-2.5 py-1 rounded-lg bg-[#0D2B30] text-[#D4B07A]">
                                {o.issuedLicenseCode}
                              </span>
                              <button
                                type="button"
                                onClick={() => copyText(o.issuedLicenseCode, o.id)}
                                className="text-xs text-[#0D5C63] font-semibold underline cursor-pointer"
                              >
                                {copiedId === o.id ? 'Copiado!' : 'Copiar código'}
                              </button>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-2 flex-shrink-0">
                          {o.status === 'pending' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleApproveOrder(o)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                Aprovar PIX & Emitir Código
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRejectOrder(o)}
                                className="px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold cursor-pointer"
                              >
                                Recusar
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteOrder(o)}
                            className="p-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 cursor-pointer"
                            title="Remover registro"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* TAB 3: CLOUD OTA & .EXE */}
              {tab === 'ota' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <form
                    onSubmit={handlePublishOta}
                    className="lg:col-span-6 rounded-2xl bg-white border border-[#E4E2DA] p-5 space-y-3.5"
                  >
                    <div className="flex items-center gap-2 font-bold text-sm text-[#102027]">
                      <CloudUpload className="w-4 h-4 text-[#0D5C63]" />
                      Publicar Atualização OTA na Nuvem (Tempo Real)
                    </div>
                    <p className="text-xs text-[#52626B]">
                      Ao publicar aqui (ou direto pelo seu app Fluxo CAD conectado à nuvem), o botão
                      flutuante <strong>Atualizar</strong> aparece instantaneamente em todos os PCs
                      clientes!
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-[#31424B] mb-1">
                          Nova versão *
                        </label>
                        <input
                          type="text"
                          required
                          value={otaVersion}
                          onChange={(e) => setOtaVersion(e.target.value)}
                          placeholder="Ex.: 1.1.0"
                          className="w-full rounded-xl border border-[#DCDAD1] px-3 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#31424B] mb-1">
                          Link do Instalador .exe (opcional)
                        </label>
                        <input
                          type="url"
                          value={otaInstallerUrl}
                          onChange={(e) => setOtaInstallerUrl(e.target.value)}
                          placeholder="https://github.com/.../FluxoCAD-Setup.exe"
                          className="w-full rounded-xl border border-[#DCDAD1] px-3 py-2 text-xs"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#31424B] mb-1">
                        Notas da atualização
                      </label>
                      <textarea
                        rows={2}
                        value={otaNotes}
                        onChange={(e) => setOtaNotes(e.target.value)}
                        placeholder="Ex.: Melhorias no Fluxo AI, correções no Exocad Watcher..."
                        className="w-full rounded-xl border border-[#DCDAD1] px-3 py-2 text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#31424B] mb-1">
                        URL direta do pacote .bundle.gz (Recomendado: GitHub Releases / R2)
                      </label>
                      <input
                        type="url"
                        value={otaDownloadUrl}
                        onChange={(e) => setOtaDownloadUrl(e.target.value)}
                        placeholder="https://github.com/.../releases/download/v1.1.0/rel-1.1.0.bundle.gz"
                        className="w-full rounded-xl border border-[#DCDAD1] px-3 py-2 text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#31424B] mb-1">
                        OU fazer upload direto do arquivo .bundle.gz
                      </label>
                      <input
                        type="file"
                        accept=".gz,.bundle.gz"
                        onChange={(e) => handleSelectBundleFile(e.target.files?.[0] || null)}
                        className="w-full text-xs text-[#52626B]"
                      />
                      {otaBundleName && (
                        <div className="text-[11px] text-emerald-700 mt-1 font-medium">
                          Arquivo pronto: {otaBundleName}
                        </div>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={publishingOta}
                      className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#0D5C63] hover:bg-[#094146] text-white font-bold text-xs cursor-pointer"
                    >
                      {publishingOta ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <CloudUpload className="w-4 h-4" />
                      )}
                      {publishingOta ? 'Publicando...' : 'Publicar OTA Agora para Todos os PCs'}
                    </button>
                  </form>

                  <div className="lg:col-span-6 space-y-4">
                    {/* Connected PCs */}
                    <div className="rounded-2xl bg-white border border-[#E4E2DA] p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 font-bold text-sm text-[#102027]">
                          <Monitor className="w-4 h-4 text-[#0D5C63]" />
                          Estações Conectadas Agora ({connectedClients.length})
                        </div>
                        <Activity className="w-4 h-4 text-emerald-600" />
                      </div>
                      {connectedClients.length === 0 ? (
                        <p className="text-xs text-[#637680]">
                          Nenhum PC cliente conectado via SSE neste momento.
                        </p>
                      ) : (
                        <div className="space-y-2 max-h-40 overflow-y-auto">
                          {connectedClients.map((c) => (
                            <div
                              key={c.id}
                              className="flex items-center justify-between text-xs bg-[#FAF9F6] border border-[#ECEAE3] rounded-xl px-3 py-2"
                            >
                              <div>
                                <strong className="text-[#102027]">{c.hostname}</strong>{' '}
                                <span className="font-mono-tech text-[10px] text-[#0D5C63]">
                                  v{c.version}
                                </span>
                              </div>
                              <span className="font-mono-tech text-[10px] text-[#637680]">{c.ip}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Release History */}
                    <div className="rounded-2xl bg-white border border-[#E4E2DA] p-4 space-y-3">
                      <div className="font-bold text-sm text-[#102027]">
                        Histórico de Versões Publicadas
                      </div>
                      {otaReleases.length === 0 ? (
                        <p className="text-xs text-[#637680]">Nenhuma versão OTA publicada na nuvem.</p>
                      ) : (
                        <div className="space-y-2 max-h-56 overflow-y-auto">
                          {otaReleases.map((r) => (
                            <div
                              key={r.releaseId}
                              className="rounded-xl bg-[#FAF9F6] border border-[#ECEAE3] p-3 text-xs space-y-1"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-[#0D2B30]">
                                  v{r.version}{' '}
                                  <span className="font-mono-tech text-[10px] font-normal text-[#637680]">
                                    ({formatBytes(r.sizeBytes)})
                                  </span>
                                </span>
                                <span className="text-[10px] text-[#637680]">
                                  {new Date(r.publishedAt).toLocaleString('pt-BR')} · {r.publishedBy}
                                </span>
                              </div>
                              <p className="text-[#52626B]">{r.notes}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: AUDIT */}
              {tab === 'audit' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="text-xs text-[#52626B]">
                      Registro em tempo real de tentativas de pirataria (código em outro PC), contas
                      banidas, códigos inválidos e ações dos administradores.
                    </div>
                    <button
                      type="button"
                      onClick={handleClearAudit}
                      className="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold cursor-pointer"
                    >
                      Limpar logs
                    </button>
                  </div>
                  {auditLogs.length === 0 ? (
                    <div className="rounded-2xl bg-white border border-[#E4E2DA] p-8 text-center text-sm text-[#637680]">
                      Nenhum evento de auditoria registrado.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {auditLogs.map((log) => (
                        <div
                          key={log.id}
                          className="rounded-xl bg-white border border-[#E4E2DA] p-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                        >
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span
                                className={`font-mono-tech text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                                  log.eventType === 'machine_mismatch' || log.eventType === 'banned_attempt'
                                    ? 'bg-red-100 text-red-700'
                                    : 'bg-[#F4F3EE] text-[#31424B]'
                                }`}
                              >
                                {log.eventType}
                              </span>
                              {log.licenseCode && (
                                <span className="font-mono-tech font-bold text-[#0D2B30]">
                                  {log.licenseCode}
                                </span>
                              )}
                              {log.userName && <span className="font-semibold">{log.userName}</span>}
                            </div>
                            <p className="text-[#52626B]">{log.detail}</p>
                          </div>
                          <div className="text-[10px] text-[#637680] font-mono-tech whitespace-nowrap">
                            {new Date(log.createdAt).toLocaleString('pt-BR')}
                            {log.ip ? ` · ${log.ip}` : ''}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 5: MULTI-ADMIN ACCOUNTS */}
              {tab === 'admins' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <form
                    onSubmit={handleCreateAdmin}
                    className="lg:col-span-5 rounded-2xl bg-white border border-[#E4E2DA] p-5 space-y-3.5"
                  >
                    <div className="flex items-center gap-2 font-bold text-sm text-[#102027]">
                      <UserPlus className="w-4 h-4 text-[#0D5C63]" />
                      Adicionar Novo Administrador
                    </div>
                    <p className="text-xs text-[#52626B]">
                      Qualquer administrador criado aqui poderá logar na Landing Page ou no app Fluxo
                      CAD e gerenciar clientes/OTA em sincronia.
                    </p>
                    <div>
                      <label className="block text-xs font-semibold text-[#31424B] mb-1">
                        Login de acesso *
                      </label>
                      <input
                        type="text"
                        required
                        value={newAdmUsername}
                        onChange={(e) => setNewAdmUsername(e.target.value)}
                        placeholder="ex.: socio.fluxo"
                        className="w-full rounded-xl border border-[#DCDAD1] px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#31424B] mb-1">
                        Nome completo *
                      </label>
                      <input
                        type="text"
                        required
                        value={newAdmName}
                        onChange={(e) => setNewAdmName(e.target.value)}
                        placeholder="Ex.: Lucas Mendes"
                        className="w-full rounded-xl border border-[#DCDAD1] px-3 py-2 text-xs"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-[#31424B] mb-1">
                          Senha (mín. 6) *
                        </label>
                        <input
                          type="password"
                          required
                          minLength={6}
                          value={newAdmPassword}
                          onChange={(e) => setNewAdmPassword(e.target.value)}
                          className="w-full rounded-xl border border-[#DCDAD1] px-3 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#31424B] mb-1">
                          Perfil
                        </label>
                        <select
                          value={newAdmRole}
                          onChange={(e) => setNewAdmRole(e.target.value as 'admin' | 'superadmin')}
                          className="w-full rounded-xl border border-[#DCDAD1] px-3 py-2 text-xs bg-white"
                        >
                          <option value="admin">Admin</option>
                          <option value="superadmin">Super Admin</option>
                        </select>
                      </div>
                    </div>
                    <button
                      type="submit"
                      className="w-full py-2.5 rounded-xl bg-[#0D5C63] hover:bg-[#094146] text-white font-bold text-xs cursor-pointer"
                    >
                      Criar Conta de Administrador
                    </button>
                  </form>

                  <div className="lg:col-span-7 rounded-2xl bg-white border border-[#E4E2DA] p-5 space-y-3">
                    <div className="font-bold text-sm text-[#102027]">
                      Administradores Ativos ({admins.length})
                    </div>
                    <div className="space-y-2">
                      {admins.map((a) => (
                        <div
                          key={a.id}
                          className="rounded-xl bg-[#FAF9F6] border border-[#ECEAE3] p-3.5 flex items-center justify-between gap-3"
                        >
                          <div>
                            <div className="font-bold text-sm text-[#102027]">
                              {a.name}{' '}
                              <span className="font-mono-tech text-xs font-normal text-[#0D5C63]">
                                @{a.username}
                              </span>
                            </div>
                            <div className="text-[11px] text-[#637680]">
                              Perfil: {a.role === 'superadmin' ? 'Super Admin' : 'Admin'} · Criado em{' '}
                              {new Date(a.createdAt).toLocaleDateString('pt-BR')}
                            </div>
                          </div>
                          {currentAdmin?.id !== a.id && (
                            <button
                              type="button"
                              onClick={() => handleDeleteAdmin(a)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Remover
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 6: SETTINGS & WEBHOOK */}
              {tab === 'settings' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <form
                    onSubmit={handleSaveSettings}
                    className="lg:col-span-7 rounded-2xl bg-white border border-[#E4E2DA] p-5 space-y-3.5"
                  >
                    <div>
                      <div className="font-bold text-sm text-[#102027]">
                        Preços dos Planos (Mensal, Anual e Vitalício), PIX e Download
                      </div>
                      <p className="text-[11px] text-[#52626B] mt-0.5">
                        Ative/desative qualquer modalidade e digite os valores livremente — a Landing
                        Page e todos os PCs atualizam na hora.
                      </p>
                    </div>

                    {/* Mensalidade */}
                    <div className="rounded-xl border border-[#E4E2DA] bg-[#FAF9F6] p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <label className="flex items-center gap-2 text-xs font-bold text-[#102027] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={settings.monthlyEnabled !== false}
                            onChange={(e) =>
                              setSettings({ ...settings, monthlyEnabled: e.target.checked })
                            }
                          />
                          <span>Mensalidade (30 dias)</span>
                        </label>
                        <span className="font-mono-tech text-[11px] font-bold text-[#0D5C63]">
                          {formatBrl(parsePriceText(monthlyPriceInput))}/mês
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-semibold text-[#31424B] mb-1">
                            Valor Mensal (R$)
                          </label>
                          <input
                            type="text"
                            inputMode="decimal"
                            value={monthlyPriceInput}
                            onChange={(e) => setMonthlyPriceInput(e.target.value)}
                            placeholder="Ex.: 97 ou 99,90"
                            className="w-full rounded-xl border border-[#DCDAD1] bg-white px-3 py-2 text-xs font-semibold"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#31424B] mb-1">
                            Título do Plano Mensal
                          </label>
                          <input
                            type="text"
                            value={settings.monthlyTitle || ''}
                            onChange={(e) =>
                              setSettings({ ...settings, monthlyTitle: e.target.value })
                            }
                            placeholder="Plano Mensal"
                            className="w-full rounded-xl border border-[#DCDAD1] bg-white px-3 py-2 text-xs"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Plano Anual */}
                    <div className="rounded-xl border border-[#E4E2DA] bg-[#FAF9F6] p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <label className="flex items-center gap-2 text-xs font-bold text-[#102027] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={settings.annualEnabled !== false}
                            onChange={(e) =>
                              setSettings({ ...settings, annualEnabled: e.target.checked })
                            }
                          />
                          <span>Plano Anual (365 dias)</span>
                        </label>
                        <span className="font-mono-tech text-[11px] font-bold text-[#0D5C63]">
                          {formatBrl(parsePriceText(annualPriceInput))}/ano (≈{' '}
                          {formatBrl(parsePriceText(annualPriceInput) / 12)}/mês)
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-semibold text-[#31424B] mb-1">
                            Valor Anual Total (R$)
                          </label>
                          <input
                            type="text"
                            inputMode="decimal"
                            value={annualPriceInput}
                            onChange={(e) => setAnnualPriceInput(e.target.value)}
                            placeholder="Ex.: 897"
                            className="w-full rounded-xl border border-[#DCDAD1] bg-white px-3 py-2 text-xs font-semibold"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#31424B] mb-1">
                            Título do Plano Anual
                          </label>
                          <input
                            type="text"
                            value={settings.annualTitle || ''}
                            onChange={(e) =>
                              setSettings({ ...settings, annualTitle: e.target.value })
                            }
                            placeholder="Plano Anual"
                            className="w-full rounded-xl border border-[#DCDAD1] bg-white px-3 py-2 text-xs"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Plano Vitalício */}
                    <div className="rounded-xl border border-[#0D5C63]/30 bg-[#E7F3F2]/40 p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <label className="flex items-center gap-2 text-xs font-bold text-[#0D2B30] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={settings.lifetimeEnabled !== false}
                            onChange={(e) =>
                              setSettings({ ...settings, lifetimeEnabled: e.target.checked })
                            }
                          />
                          <span>Plano Vitalício (Pagamento Único)</span>
                        </label>
                        <span className="font-mono-tech text-[11px] font-bold text-[#0D2B30]">
                          {formatBrl(parsePriceText(lifetimePriceInput))} único
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-semibold text-[#31424B] mb-1">
                            Valor Vitalício (R$)
                          </label>
                          <input
                            type="text"
                            inputMode="decimal"
                            value={lifetimePriceInput}
                            onChange={(e) => setLifetimePriceInput(e.target.value)}
                            placeholder="Ex.: 497"
                            className="w-full rounded-xl border border-[#DCDAD1] bg-white px-3 py-2 text-xs font-semibold"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#31424B] mb-1">
                            Título do Plano Vitalício
                          </label>
                          <input
                            type="text"
                            value={settings.planTitle}
                            onChange={(e) => setSettings({ ...settings, planTitle: e.target.value })}
                            className="w-full rounded-xl border border-[#DCDAD1] bg-white px-3 py-2 text-xs"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#31424B] mb-1">
                          Subtítulo / Benefícios
                        </label>
                        <input
                          type="text"
                          value={settings.planSubtitle}
                          onChange={(e) =>
                            setSettings({ ...settings, planSubtitle: e.target.value })
                          }
                          className="w-full rounded-xl border border-[#DCDAD1] bg-white px-3 py-2 text-xs"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-[#31424B] mb-1">
                          Chave PIX (CPF, CNPJ, E-mail, Celular ou Aleatória)
                        </label>
                        <input
                          type="text"
                          value={settings.pixKey}
                          onChange={(e) => setSettings({ ...settings, pixKey: e.target.value })}
                          placeholder="Sua chave PIX para gerar QR Code"
                          className="w-full rounded-xl border border-[#DCDAD1] px-3 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#31424B] mb-1">
                          Favorecido do PIX
                        </label>
                        <input
                          type="text"
                          value={settings.pixBeneficiary}
                          onChange={(e) =>
                            setSettings({ ...settings, pixBeneficiary: e.target.value })
                          }
                          className="w-full rounded-xl border border-[#DCDAD1] px-3 py-2 text-xs"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-[#31424B] mb-1">
                          URL do Instalador FluxoCAD-Setup.exe
                        </label>
                        <input
                          type="url"
                          value={settings.installerUrl}
                          onChange={(e) => setSettings({ ...settings, installerUrl: e.target.value })}
                          placeholder="https://github.com/.../FluxoCAD-Setup.exe"
                          className="w-full rounded-xl border border-[#DCDAD1] px-3 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#31424B] mb-1">
                          Versão do Instalador
                        </label>
                        <input
                          type="text"
                          value={settings.installerVersion}
                          onChange={(e) =>
                            setSettings({ ...settings, installerVersion: e.target.value })
                          }
                          className="w-full rounded-xl border border-[#DCDAD1] px-3 py-2 text-xs"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-xl bg-[#0D5C63] hover:bg-[#094146] text-white font-bold text-xs cursor-pointer"
                    >
                      Salvar Preços e Configurações Públicas
                    </button>
                  </form>

                  <div className="lg:col-span-5 space-y-4">
                    {/* Webhook Ready Card */}
                    <div className="rounded-2xl bg-white border border-[#E4E2DA] p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 font-bold text-sm text-[#102027]">
                          <Webhook className="w-4 h-4 text-[#0D5C63]" />
                          Webhook Automático (Futuro)
                        </div>
                        <span
                          className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                            health?.webhookEnabled
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {health?.webhookEnabled ? 'Ativo' : 'Preparado'}
                        </span>
                      </div>
                      <p className="text-xs text-[#52626B]">
                        Para emissão 100% automática de códigos via Mercado Pago, Asaas ou Kiwify,
                        defina <code className="font-mono-tech">WEBHOOK_SECRET</code> no Render e
                        aponte o gateway para:
                      </p>
                      <div className="rounded-xl bg-[#FAF9F6] border border-[#ECEAE3] p-2.5 font-mono-tech text-[11px] text-[#0D2B30] break-all">
                        POST {originUrl}/api/webhook/mercadopago
                      </div>
                    </div>

                    {/* Change Password */}
                    <form
                      onSubmit={handleChangePassword}
                      className="rounded-2xl bg-white border border-[#E4E2DA] p-5 space-y-3"
                    >
                      <div className="font-bold text-sm text-[#102027]">Alterar Minha Senha</div>
                      <input
                        type="password"
                        required
                        value={curPw}
                        onChange={(e) => setCurPw(e.target.value)}
                        placeholder="Senha atual"
                        className="w-full rounded-xl border border-[#DCDAD1] px-3 py-2 text-xs"
                      />
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={newPw}
                        onChange={(e) => setNewPw(e.target.value)}
                        placeholder="Nova senha (mín. 6 caracteres)"
                        className="w-full rounded-xl border border-[#DCDAD1] px-3 py-2 text-xs"
                      />
                      <button
                        type="submit"
                        className="w-full py-2.5 rounded-xl bg-[#0D2B30] hover:bg-[#143d44] text-white font-bold text-xs cursor-pointer"
                      >
                        Atualizar Senha
                      </button>
                    </form>
                  </div>
                </div>
              )}

              {/* TAB: AVISOS NOS LEMBRETES */}
              {tab === 'announcements' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <form
                    onSubmit={handleCreateAnnouncement}
                    className="lg:col-span-5 rounded-2xl bg-white border border-[#E4E2DA] p-5 space-y-3.5 h-fit"
                  >
                    <div className="flex items-center gap-2 font-bold text-sm text-[#102027]">
                      <Bell className="w-4 h-4 text-[#0D5C63]" />
                      Publicar Nota nos Lembretes (Global)
                    </div>
                    <p className="text-xs text-[#52626B]">
                      Qualquer nota criada aqui aparece automaticamente no sino de Lembretes de todos os usuários do Fluxo CAD.
                    </p>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#31424B] mb-1">
                        Título *
                      </label>
                      <input
                        type="text"
                        required
                        value={annTitle}
                        onChange={(e) => setAnnTitle(e.target.value)}
                        placeholder="Ex.: Nova atualização disponível!"
                        className="w-full rounded-xl border border-[#DCDAD1] px-3 py-2 text-xs text-[#102027]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#31424B] mb-1">
                        Mensagem *
                      </label>
                      <textarea
                        required
                        rows={4}
                        value={annMessage}
                        onChange={(e) => setAnnMessage(e.target.value)}
                        placeholder="Escreva o comunicado para todos os estúdios..."
                        className="w-full rounded-xl border border-[#DCDAD1] px-3 py-2 text-xs text-[#102027] resize-none"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#31424B] mb-1">
                          Categoria
                        </label>
                        <select
                          value={annLevel}
                          onChange={(e) =>
                            setAnnLevel(e.target.value as 'info' | 'update' | 'warning' | 'success')
                          }
                          className="w-full rounded-xl border border-[#DCDAD1] bg-white px-2.5 py-2 text-xs"
                        >
                          <option value="info">Comunicado</option>
                          <option value="update">Atualização</option>
                          <option value="success">Novidade</option>
                          <option value="warning">Alerta</option>
                        </select>
                      </div>
                      <label className="flex items-end pb-2 gap-2 text-xs font-semibold text-[#31424B] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={annPinned}
                          onChange={(e) => setAnnPinned(e.target.checked)}
                        />
                        <Pin className="w-3.5 h-3.5 text-amber-600" />
                        Fixar topo
                      </label>
                    </div>
                    <button
                      type="submit"
                      disabled={savingAnn}
                      className="w-full py-2.5 rounded-xl bg-[#0D5C63] hover:bg-[#094146] text-white font-bold text-xs cursor-pointer disabled:opacity-60"
                    >
                      {savingAnn ? 'Enviando...' : 'Publicar nos Lembretes de Todos'}
                    </button>
                  </form>

                  <div className="lg:col-span-7 rounded-2xl bg-white border border-[#E4E2DA] p-5 space-y-3">
                    <div className="font-bold text-sm text-[#102027]">
                      Avisos Ativos ({announcements.length})
                    </div>
                    {announcements.length === 0 ? (
                      <div className="py-10 text-center text-xs text-[#64748B]">
                        Nenhum aviso global publicado ainda.
                      </div>
                    ) : (
                      <div className="space-y-2.5 max-h-[440px] overflow-y-auto pr-1">
                        {announcements.map((a) => (
                          <div
                            key={a.id}
                            className="rounded-xl border border-[#E4E2DA] bg-[#FAF9F6] p-3.5 flex items-start justify-between gap-3"
                          >
                            <div className="min-w-0 space-y-1">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                {a.pinned && (
                                  <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                                    Fixado
                                  </span>
                                )}
                                <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-white border border-[#E4E2DA] text-[#52626B]">
                                  {a.level}
                                </span>
                                <span className="font-bold text-xs text-[#102027]">{a.title}</span>
                              </div>
                              <p className="text-xs text-[#31424B] whitespace-pre-wrap">{a.message}</p>
                              <div className="text-[10px] text-[#64748B]">
                                Por {a.author} · {new Date(a.createdAt).toLocaleString('pt-BR')}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => void handleDeleteAnnouncement(a)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer shrink-0"
                              title="Remover aviso"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Submodal: Create / Edit User */}
      {showUserForm && (
        <div
          className="fixed inset-0 z-[60] bg-black/55 flex items-center justify-center p-4"
          onClick={() => setShowUserForm(false)}
        >
          <form
            onSubmit={handleSaveUser}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl bg-white border border-[#E4E2DA] p-5 space-y-3.5 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-[#102027]">
                {editingUser ? `Editar ${editingUser.name}` : 'Novo Usuário / Emitir Código Único'}
              </h3>
              <button
                type="button"
                onClick={() => setShowUserForm(false)}
                className="p-1.5 rounded-lg hover:bg-[#F4F3EE] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#31424B] mb-1">Nome *</label>
                <input
                  type="text"
                  required
                  value={uForm.name}
                  onChange={(e) => setUForm({ ...uForm, name: e.target.value })}
                  className="w-full rounded-xl border border-[#DCDAD1] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#31424B] mb-1">E-mail</label>
                <input
                  type="email"
                  value={uForm.email}
                  onChange={(e) => setUForm({ ...uForm, email: e.target.value })}
                  className="w-full rounded-xl border border-[#DCDAD1] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#31424B] mb-1">
                  Número / WhatsApp
                </label>
                <input
                  type="tel"
                  value={uForm.phone}
                  onChange={(e) => setUForm({ ...uForm, phone: e.target.value })}
                  className="w-full rounded-xl border border-[#DCDAD1] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#31424B] mb-1">Idade</label>
                <input
                  type="number"
                  min={1}
                  max={120}
                  value={uForm.age}
                  onChange={(e) => setUForm({ ...uForm, age: e.target.value })}
                  className="w-full rounded-xl border border-[#DCDAD1] px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#31424B] mb-1">
                Nome do Estúdio / Laboratório
              </label>
              <input
                type="text"
                value={uForm.studioName}
                onChange={(e) => setUForm({ ...uForm, studioName: e.target.value })}
                className="w-full rounded-xl border border-[#DCDAD1] px-3 py-2 text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#31424B] mb-1">
                  Modalidade do Plano
                </label>
                <select
                  value={uForm.planPreset}
                  onChange={(e) => {
                    const preset = e.target.value as CloudPlanPreset;
                    setUForm({
                      ...uForm,
                      planPreset: preset,
                      accessType: preset === 'lifetime' ? 'lifetime' : 'temporary',
                      durationValue:
                        preset === 'monthly' ? '30' : preset === 'annual' ? '365' : uForm.durationValue || '24',
                      durationUnit:
                        preset === 'monthly' || preset === 'annual' ? 'days' : uForm.durationUnit,
                      paymentStatus:
                        preset === 'monthly' || preset === 'annual' ? 'paid' : uForm.paymentStatus,
                    });
                  }}
                  className="w-full rounded-xl border border-[#DCDAD1] px-3 py-2 text-xs bg-white"
                >
                  <option value="lifetime">Plano Vitalício (Permanente)</option>
                  <option value="monthly">Plano Mensal (30 dias)</option>
                  <option value="annual">Plano Anual (365 dias)</option>
                  <option value="temporary">Acesso Momentâneo (Personalizado)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#31424B] mb-1">
                  Origem da Liberação
                </label>
                <select
                  value={uForm.paymentStatus}
                  onChange={(e) => setUForm({ ...uForm, paymentStatus: e.target.value })}
                  className="w-full rounded-xl border border-[#DCDAD1] px-3 py-2 text-xs bg-white"
                >
                  <option value="paid">Pago (Cliente Pagante)</option>
                  <option value="granted_by_admin">Concedido pelo Admin</option>
                  <option value="pending">Pendente (Bloqueado)</option>
                </select>
              </div>
            </div>

            {uForm.planPreset !== 'lifetime' && (
              <div className="flex gap-2">
                <div className="w-24">
                  <label className="block text-xs font-semibold text-[#31424B] mb-1">Tempo</label>
                  <input
                    type="number"
                    min={1}
                    value={uForm.durationValue}
                    onChange={(e) => setUForm({ ...uForm, durationValue: e.target.value })}
                    className="w-full rounded-xl border border-[#DCDAD1] px-2.5 py-2 text-xs"
                  />
                </div>
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-[#31424B] mb-1">Unidade</label>
                  <select
                    value={uForm.durationUnit}
                    onChange={(e) =>
                      setUForm({
                        ...uForm,
                        durationUnit: e.target.value as 'minutes' | 'hours' | 'days' | 'months',
                      })
                    }
                    className="w-full rounded-xl border border-[#DCDAD1] px-2.5 py-2 text-xs bg-white"
                  >
                    <option value="minutes">Minutos</option>
                    <option value="hours">Horas</option>
                    <option value="days">Dias</option>
                    <option value="months">Meses</option>
                  </select>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#31424B] mb-1.5">
                Módulos Permitidos
              </label>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {[
                  { key: 'jarvis' as const, label: 'Fluxo AI (Voz & IA)' },
                  { key: 'exocad' as const, label: 'Leitor Exocad XML' },
                  { key: 'pcSearch' as const, label: 'Busca no PC' },
                  { key: 'ota' as const, label: 'Atualizações OTA' },
                ].map((m) => (
                  <label
                    key={m.key}
                    className="flex items-center gap-2 rounded-xl border border-[#E4E2DA] px-3 py-2 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={uForm.features[m.key]}
                      onChange={(e) =>
                        setUForm({
                          ...uForm,
                          features: { ...uForm.features, [m.key]: e.target.checked },
                        })
                      }
                    />
                    <span>{m.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#31424B] mb-1">Observações</label>
              <input
                type="text"
                value={uForm.notes}
                onChange={(e) => setUForm({ ...uForm, notes: e.target.value })}
                className="w-full rounded-xl border border-[#DCDAD1] px-3 py-2 text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowUserForm(false)}
                className="px-4 py-2 rounded-xl bg-[#F4F3EE] text-xs font-semibold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#0D5C63] hover:bg-[#094146] text-white text-xs font-bold cursor-pointer"
              >
                {editingUser ? 'Salvar Alterações' : 'Criar e Gerar Código Único'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Submodal: Ban User */}
      {banTarget && (
        <div
          className="fixed inset-0 z-[60] bg-black/55 flex items-center justify-center p-4"
          onClick={() => setBanTarget(null)}
        >
          <form
            onSubmit={handleConfirmBan}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white border border-[#E4E2DA] p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-[#102027]">Banir {banTarget.name}</h3>
              <button
                type="button"
                onClick={() => setBanTarget(null)}
                className="p-1.5 rounded-lg hover:bg-[#F4F3EE] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setBanPermanent(false)}
                className={`flex-1 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                  !banPermanent
                    ? 'bg-amber-100 border-amber-400 text-amber-900'
                    : 'bg-white border-[#DCDAD1] text-[#52626B]'
                }`}
              >
                <Clock className="w-3.5 h-3.5 inline mr-1" />
                Temporário
              </button>
              <button
                type="button"
                onClick={() => setBanPermanent(true)}
                className={`flex-1 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                  banPermanent
                    ? 'bg-red-100 border-red-400 text-red-900'
                    : 'bg-white border-[#DCDAD1] text-[#52626B]'
                }`}
              >
                <Ban className="w-3.5 h-3.5 inline mr-1" />
                Permanente
              </button>
            </div>

            {!banPermanent && (
              <div className="flex gap-2">
                <input
                  type="number"
                  min={1}
                  value={banDuration}
                  onChange={(e) => setBanDuration(e.target.value)}
                  className="w-24 rounded-xl border border-[#DCDAD1] px-3 py-2 text-xs"
                />
                <select
                  value={banUnit}
                  onChange={(e) => setBanUnit(e.target.value as 'hours' | 'days' | 'months')}
                  className="flex-1 rounded-xl border border-[#DCDAD1] px-3 py-2 text-xs bg-white"
                >
                  <option value="hours">Horas</option>
                  <option value="days">Dias</option>
                  <option value="months">Meses</option>
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#31424B] mb-1">
                Motivo (exibido ao usuário)
              </label>
              <input
                type="text"
                value={banReason}
                onChange={(e) => setBanReason(e.target.value)}
                placeholder="Ex.: Compartilhamento indevido de licença"
                className="w-full rounded-xl border border-[#DCDAD1] px-3 py-2 text-xs"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBanTarget(null)}
                className="px-4 py-2 rounded-xl bg-[#F4F3EE] text-xs font-semibold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
              >
                Confirmar Bloqueio
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Submodal: Recado Direto */}
      {msgTarget && (
        <div
          className="fixed inset-0 z-[60] bg-black/55 flex items-center justify-center p-4"
          onClick={() => setMsgTarget(null)}
        >
          <form
            onSubmit={handleSendDirectMessage}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl bg-white border border-[#E4E2DA] p-5 space-y-4 shadow-2xl max-h-[85vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base text-[#102027]">Recado Direto para {msgTarget.name}</h3>
                <p className="text-[11px] text-[#637680]">{msgTarget.flexxEmail || msgTarget.licenseCode}</p>
              </div>
              <button
                type="button"
                onClick={() => setMsgTarget(null)}
                className="p-1.5 rounded-lg hover:bg-[#F4F3EE] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={msgTitle}
                onChange={(e) => setMsgTitle(e.target.value)}
                placeholder="Título do recado..."
                className="sm:col-span-2 rounded-xl border border-[#DCDAD1] px-3 py-2 text-xs"
              />
              <select
                value={msgLevel}
                onChange={(e) => setMsgLevel(e.target.value as 'info' | 'success' | 'warning' | 'update')}
                className="rounded-xl border border-[#DCDAD1] px-3 py-2 text-xs bg-white"
              >
                <option value="info">Informativo</option>
                <option value="success">Liberação / OK</option>
                <option value="warning">Aviso / Cobrança</option>
                <option value="update">Novidade</option>
              </select>
            </div>

            <textarea
              rows={3}
              required
              value={msgBody}
              onChange={(e) => setMsgBody(e.target.value)}
              placeholder="Escreva a mensagem que vai aparecer destacada no app do usuário..."
              className="w-full rounded-xl border border-[#DCDAD1] px-3 py-2 text-xs resize-none"
            />

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setMsgTarget(null)}
                className="px-4 py-2 rounded-xl bg-[#F4F3EE] text-xs font-semibold cursor-pointer"
              >
                Fechar
              </button>
              <button
                type="submit"
                disabled={savingMsg || !msgBody.trim()}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {savingMsg ? 'Enviando...' : 'Enviar Recado'}
              </button>
            </div>

            {(msgTarget.adminMessages || []).length > 0 && (
              <div className="pt-3 border-t border-[#ECEAE3] space-y-2">
                <div className="text-[11px] font-bold text-[#52626B]">
                  Recados enviados ({(msgTarget.adminMessages || []).length})
                </div>
                {(msgTarget.adminMessages || []).map((m) => (
                  <div
                    key={m.id}
                    className="p-2.5 rounded-xl bg-[#FAF9F6] border border-[#E4E2DA] flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#102027]">{m.title}</div>
                      <div className="text-xs text-[#52626B] whitespace-pre-wrap">{m.message}</div>
                      <div className="text-[10px] text-[#7A8C96] mt-0.5">
                        {new Date(m.createdAt).toLocaleString('pt-BR')} {m.readAt ? '· Lido' : '· Não lido'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteDirectMessage(msgTarget.id, m.id)}
                      className="p-1 rounded-lg hover:bg-red-50 text-red-600 cursor-pointer shrink-0"
                      title="Excluir recado"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </form>
        </div>
      )}

      {/* Submodal: Ceder Código FCAD- */}
      {grantTarget && (
        <div
          className="fixed inset-0 z-[60] bg-black/55 flex items-center justify-center p-4"
          onClick={() => setGrantTarget(null)}
        >
          <form
            onSubmit={handleConfirmGrantCode}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white border border-[#E4E2DA] p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base text-[#102027]">Ceder Código para {grantTarget.name}</h3>
                <p className="text-[11px] text-[#637680]">{grantTarget.flexxEmail || grantTarget.email || 'Conta Flexx'}</p>
              </div>
              <button
                type="button"
                onClick={() => setGrantTarget(null)}
                className="p-1.5 rounded-lg hover:bg-[#F4F3EE] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[#31424B]">Plano do Código</label>
              <select
                value={grantPreset}
                onChange={(e) =>
                  setGrantPreset(e.target.value as 'monthly' | 'annual' | 'lifetime' | 'temporary')
                }
                className="w-full rounded-xl border border-[#DCDAD1] px-3 py-2 text-xs bg-white"
              >
                <option value="monthly">Plano Mensal (30 dias)</option>
                <option value="annual">Plano Anual (365 dias)</option>
                <option value="lifetime">Plano Vitalício</option>
                <option value="temporary">Temporário (7 dias)</option>
              </select>
            </div>

            <label className="flex items-center gap-2 text-xs text-[#31424B] cursor-pointer">
              <input
                type="checkbox"
                checked={grantActivateNow}
                onChange={(e) => setGrantActivateNow(e.target.checked)}
              />
              <span>Ativar plano imediatamente nesta conta (desmarque para aguardar resgate)</span>
            </label>

            <label className="flex items-center gap-2 text-xs text-[#31424B] cursor-pointer">
              <input
                type="checkbox"
                checked={grantSendNotice}
                onChange={(e) => setGrantSendNotice(e.target.checked)}
              />
              <span>Enviar recado automático no app com o código</span>
            </label>

            <input
              type="text"
              value={grantNote}
              onChange={(e) => setGrantNote(e.target.value)}
              placeholder="Observação opcional (ex.: Cortesia parceiro)..."
              className="w-full rounded-xl border border-[#DCDAD1] px-3 py-2 text-xs"
            />

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setGrantTarget(null)}
                className="px-4 py-2 rounded-xl bg-[#F4F3EE] text-xs font-semibold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={grantingCode}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {grantingCode ? 'Gerando...' : 'Gerar & Ceder Código'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
