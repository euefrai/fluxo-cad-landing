import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  KeyRound,
  Loader2,
  MessageCircle,
  QrCode,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { buildWhatsappUrl } from '@/data/fluxoData';
import { buildPixBrCode, generatePixQrDataUrl } from '@/utils/pix';

export type PlanBillingOption = 'monthly' | 'annual' | 'lifetime';

export interface CheckoutPublicSettings {
  planTitle: string;
  planSubtitle: string;
  monthlyEnabled?: boolean;
  monthlyPrice?: number;
  monthlyTitle?: string;
  annualEnabled?: boolean;
  annualPrice?: number;
  annualTitle?: string;
  lifetimeEnabled?: boolean;
  lifetimePrice: number;
  pixKey: string;
  pixBeneficiary: string;
  supportWhatsapp: string;
  installerUrl: string;
  installerVersion: string;
}

interface SubmittedOrder {
  id: string;
  name: string;
  email: string;
  phone: string;
  amount: number;
  status: 'pending' | 'approved' | 'rejected';
  issuedLicenseCode?: string;
}

interface LifetimeCheckoutModalProps {
  open: boolean;
  onClose: () => void;
  checkout: CheckoutPublicSettings;
  initialPlan?: PlanBillingOption;
}

export function LifetimeCheckoutModal({
  open,
  onClose,
  checkout,
  initialPlan = 'lifetime',
}: LifetimeCheckoutModalProps) {
  const enabledPlans = useMemo(() => {
    const list: Array<{
      id: PlanBillingOption;
      label: string;
      price: number;
      period: string;
      txId: string;
    }> = [];
    if (checkout.monthlyEnabled !== false) {
      list.push({
        id: 'monthly',
        label: checkout.monthlyTitle || 'Plano Mensal',
        price: Number.isFinite(Number(checkout.monthlyPrice)) ? Number(checkout.monthlyPrice) : 97,
        period: '30 dias de acesso completo',
        txId: 'FLUXOCADMENSAL',
      });
    }
    if (checkout.annualEnabled !== false) {
      list.push({
        id: 'annual',
        label: checkout.annualTitle || 'Plano Anual',
        price: Number.isFinite(Number(checkout.annualPrice)) ? Number(checkout.annualPrice) : 897,
        period: '365 dias de acesso completo',
        txId: 'FLUXOCADANUAL',
      });
    }
    if (checkout.lifetimeEnabled !== false || list.length === 0) {
      list.push({
        id: 'lifetime',
        label: checkout.planTitle || 'Plano Vitalício',
        price: Number.isFinite(Number(checkout.lifetimePrice)) ? Number(checkout.lifetimePrice) : 497,
        period: 'Pagamento único vitalício',
        txId: 'FLUXOCADVITALICIO',
      });
    }
    return list;
  }, [checkout]);

  const [selectedPlan, setSelectedPlan] = useState<PlanBillingOption>(initialPlan);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [studioName, setStudioName] = useState('');
  const [receiptNote, setReceiptNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [qrUrl, setQrUrl] = useState('');
  const [copiedPix, setCopiedPix] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [order, setOrder] = useState<SubmittedOrder | null>(() => {
    try {
      const saved = localStorage.getItem('fluxo_cad_pending_order');
      return saved ? (JSON.parse(saved) as SubmittedOrder) : null;
    } catch {
      return null;
    }
  });
  const [checkingOrder, setCheckingOrder] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (enabledPlans.some((p) => p.id === initialPlan)) {
      setSelectedPlan(initialPlan);
    } else if (enabledPlans[0]) {
      setSelectedPlan(enabledPlans[0].id);
    }
  }, [open, initialPlan, enabledPlans]);

  const currentPlan = useMemo(
    () => enabledPlans.find((p) => p.id === selectedPlan) || enabledPlans[0],
    [enabledPlans, selectedPlan]
  );

  const brCode = useMemo(() => {
    if (!checkout.pixKey || !currentPlan) return '';
    return buildPixBrCode({
      pixKey: checkout.pixKey,
      merchantName: checkout.pixBeneficiary || 'FLUXO CAD',
      amount: currentPlan.price,
      txId: currentPlan.txId,
    });
  }, [checkout.pixKey, checkout.pixBeneficiary, currentPlan]);

  useEffect(() => {
    if (!open || !brCode) {
      setQrUrl('');
      return;
    }
    let alive = true;
    generatePixQrDataUrl(brCode)
      .then((url) => {
        if (alive) setQrUrl(url);
      })
      .catch(() => {
        if (alive) setQrUrl('');
      });
    return () => {
      alive = false;
    };
  }, [open, brCode]);

  const checkOrderStatus = async (orderId: string) => {
    setCheckingOrder(true);
    try {
      const res = await fetch(`/api/license/central-order/${encodeURIComponent(orderId)}`);
      if (!res.ok) return;
      const data = await res.json();
      if (data?.ok && data.order) {
        setOrder(data.order);
        localStorage.setItem('fluxo_cad_pending_order', JSON.stringify(data.order));
      }
    } catch {
      // ignora erro transitório de rede
    } finally {
      setCheckingOrder(false);
    }
  };

  useEffect(() => {
    if (!open || !order?.id || order.status !== 'pending') return;
    const timer = window.setInterval(() => {
      void checkOrderStatus(order.id);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [open, order?.id, order?.status]);

  if (!open) return null;

  const handleCopy = async (text: string, type: 'pix' | 'code') => {
    try {
      await navigator.clipboard.writeText(text);
      if (type === 'pix') {
        setCopiedPix(true);
        window.setTimeout(() => setCopiedPix(false), 2000);
      } else {
        setCopiedCode(true);
        window.setTimeout(() => setCopiedCode(false), 2000);
      }
    } catch {
      // fallback silencioso
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!name.trim()) {
      setError('Informe seu nome completo.');
      return;
    }
    if (!phone.trim() && !email.trim()) {
      setError('Informe seu WhatsApp ou E-mail para receber o código único.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/license/central-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim(),
          studioName: studioName.trim(),
          receiptNote: receiptNote.trim(),
          planOption: currentPlan?.id || 'lifetime',
          paymentMethod: 'PIX',
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data?.error || 'Não foi possível registrar seu pedido no servidor.');
      }
      setOrder(data.order);
      localStorage.setItem('fluxo_cad_pending_order', JSON.stringify(data.order));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Erro ao conectar à Central. Tente novamente ou finalize pelo WhatsApp.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const resetOrder = () => {
    setOrder(null);
    localStorage.removeItem('fluxo_cad_pending_order');
  };

  const formattedPrice = (currentPlan?.price ?? checkout.lifetimePrice).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });

  const activePlanLabel = currentPlan?.label || checkout.planTitle;

  const whatsappReceiptLink = order
    ? buildWhatsappUrl(
        `Olá! Acabei de registrar meu pedido do ${activePlanLabel} (${formattedPrice}).\nPedido: ${order.id}\nNome: ${order.name}\nSegue o comprovante PIX para liberação do meu código único!`
      )
    : buildWhatsappUrl(
        `Olá! Quero adquirir o ${activePlanLabel} (${formattedPrice}) via PIX e receber meu código único.`
      );

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0A1B1F]/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-3xl bg-white border border-[#E4E2DA] shadow-2xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#0D2B30] text-white px-6 py-5 flex items-start justify-between gap-4">
          <div>
            <div className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#D4B07A] font-semibold">
              {currentPlan?.period || 'Licença Oficial · PIX'}
            </div>
            <h3 className="text-xl sm:text-2xl font-bold mt-1">{activePlanLabel}</h3>
            <p className="text-xs text-[#BDD0D3] mt-1">{checkout.planSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
            aria-label="Fechar checkout"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 max-h-[82vh] overflow-y-auto space-y-5">
          {/* Seletor de Modalidade (Mensal / Anual / Vitalício) */}
          {!order && enabledPlans.length > 1 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {enabledPlans.map((pl) => {
                const isActive = currentPlan?.id === pl.id;
                return (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => setSelectedPlan(pl.id)}
                    className={`rounded-2xl p-3 text-left border transition cursor-pointer ${
                      isActive
                        ? 'bg-[#0D2B30] text-white border-[#0D2B30] shadow-sm'
                        : 'bg-[#FAF9F6] text-[#102027] border-[#E4E2DA] hover:border-[#0D5C63]/50'
                    }`}
                  >
                    <div
                      className={`text-[10px] font-mono-tech uppercase font-semibold ${
                        isActive ? 'text-[#D4B07A]' : 'text-[#0D5C63]'
                      }`}
                    >
                      {pl.id === 'monthly' ? 'Mensal · 30d' : pl.id === 'annual' ? 'Anual · 365d' : 'Vitalício'}
                    </div>
                    <div className="text-lg font-bold font-display tabular-nums mt-0.5">
                      {pl.price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
          {/* Pedido já APROVADO -> Exibe Código Único Vitalício */}
          {order && order.status === 'approved' && order.issuedLicenseCode ? (
            <div className="space-y-5 text-center py-2">
              <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                <h4 className="text-2xl font-bold text-[#102027]">Pagamento Aprovado!</h4>
                <p className="text-sm text-[#52626B] mt-1">
                  Seu código exclusivo e vitalício já está liberado. Guarde-o com segurança — ao
                  ativar no Fluxo CAD, ele ficará vinculado ao seu computador.
                </p>
              </div>

              <div className="rounded-2xl bg-[#0D2B30] text-white p-5 space-y-3">
                <div className="font-mono-tech text-[11px] uppercase tracking-widest text-[#D4B07A]">
                  Seu Código Único de Ativação
                </div>
                <div className="text-2xl sm:text-3xl font-mono-tech font-bold tracking-wider text-white select-all">
                  {order.issuedLicenseCode}
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(order.issuedLicenseCode || '', 'code')}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#D4B07A] hover:bg-[#e1c08d] text-[#0D2B30] font-bold text-xs transition cursor-pointer"
                >
                  {copiedCode ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copiedCode ? 'Código copiado!' : 'Copiar Código Único'}
                </button>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                {checkout.installerUrl && (
                  <a
                    href={checkout.installerUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#0D5C63] hover:bg-[#094146] text-white font-semibold text-sm transition"
                  >
                    <Download className="w-4 h-4" />
                    Baixar FluxoCAD-Setup.exe (v{checkout.installerVersion})
                  </a>
                )}
                <button
                  type="button"
                  onClick={resetOrder}
                  className="text-xs text-[#637680] hover:text-[#102027] underline cursor-pointer"
                >
                  Fazer outro pedido
                </button>
              </div>
            </div>
          ) : order && order.status === 'pending' ? (
            /* Pedido PENDENTE -> Aguardando Aprovação Manual do Admin */
            <div className="space-y-5">
              <div className="rounded-2xl bg-[#FAF9F6] border border-[#E4E2DA] p-5 flex items-start gap-4">
                <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center flex-shrink-0">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div className="space-y-1 flex-1">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <h4 className="font-bold text-[#102027]">
                      Pedido registrado — aguardando confirmação do PIX
                    </h4>
                    <span className="text-[11px] font-mono-tech px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-semibold">
                      #{order.id.slice(-8)}
                    </span>
                  </div>
                  <p className="text-xs text-[#52626B] leading-relaxed">
                    Assim que nossa equipe confirmar seu PIX no painel administrativo, seu código
                    único <strong className="font-mono-tech">FCAD-XXXX-XXXX-XXXX</strong> aparecerá{' '}
                    <strong>automaticamente nesta tela</strong>!
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <a
                  href={whatsappReceiptLink}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#0D5C63] hover:bg-[#094146] text-white font-semibold text-sm transition"
                >
                  <MessageCircle className="w-4 h-4" />
                  Enviar comprovante no WhatsApp
                </a>
                <button
                  type="button"
                  onClick={() => checkOrderStatus(order.id)}
                  disabled={checkingOrder}
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#F4F3EE] hover:bg-[#E9E7DF] text-[#102027] font-semibold text-sm transition cursor-pointer"
                >
                  <RefreshCw className={`w-4 h-4 ${checkingOrder ? 'animate-spin' : ''}`} />
                  Verificar agora
                </button>
              </div>

              <div className="flex items-center justify-between text-xs text-[#637680] pt-2 border-t border-[#ECEAE3]">
                <span>Verificação automática a cada 5 segundos...</span>
                <button
                  type="button"
                  onClick={resetOrder}
                  className="hover:text-[#102027] underline cursor-pointer"
                >
                  Alterar dados / Novo pedido
                </button>
              </div>
            </div>
          ) : (
            /* Formulário + QR Code PIX */
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              {/* Coluna PIX */}
              <div className="md:col-span-5 rounded-2xl bg-[#FAF9F6] border border-[#E4E2DA] p-4 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono-tech uppercase text-[#0D5C63] font-semibold">
                      {currentPlan?.id === 'monthly'
                        ? 'Mensalidade'
                        : currentPlan?.id === 'annual'
                          ? 'Valor anual'
                          : 'Valor único'}
                    </span>
                    <span className="text-2xl font-bold font-display text-[#102027] tabular-nums">
                      {formattedPrice}
                    </span>
                  </div>

                  {checkout.pixKey ? (
                    <div className="space-y-3 text-center">
                      {qrUrl ? (
                        <img
                          src={qrUrl}
                          alt="QR Code PIX Fluxo CAD"
                          className="w-44 h-44 mx-auto rounded-xl border border-[#E4E2DA] bg-white p-1.5"
                        />
                      ) : (
                        <div className="w-44 h-44 mx-auto rounded-xl border border-[#E4E2DA] bg-white flex items-center justify-center text-[#8CA6AA]">
                          <QrCode className="w-10 h-10" />
                        </div>
                      )}
                      <div className="text-[11px] text-[#52626B]">
                        Favorecido: <strong>{checkout.pixBeneficiary}</strong>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy(brCode || checkout.pixKey, 'pix')}
                        className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#0D2B30] hover:bg-[#143d44] text-white text-xs font-semibold transition cursor-pointer"
                      >
                        {copiedPix ? <Check className="w-4 h-4 text-[#D4B07A]" /> : <Copy className="w-4 h-4" />}
                        {copiedPix ? 'PIX Copia e Cola copiado!' : 'Copiar PIX Copia e Cola'}
                      </button>
                      <div className="text-[10px] font-mono-tech text-[#637680] break-all">
                        Chave: {checkout.pixKey}
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl bg-white border border-dashed border-[#D6D3C9] p-4 text-center space-y-2">
                      <QrCode className="w-8 h-8 mx-auto text-[#0D5C63]" />
                      <p className="text-xs text-[#52626B] leading-relaxed">
                        Preencha seus dados ao lado e envie seu pedido para receber a chave PIX
                        oficial direto no WhatsApp da VEXX Web.
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex items-start gap-2 text-[11px] text-[#52626B] pt-2 border-t border-[#E4E2DA]">
                  <ShieldCheck className="w-4 h-4 text-[#0D5C63] flex-shrink-0 mt-0.5" />
                  <span>
                    Sem mensalidades. Código vitalício exclusivo vinculado à sua estação Windows.
                  </span>
                </div>
              </div>

              {/* Coluna Formulário */}
              <form onSubmit={handleSubmit} className="md:col-span-7 space-y-3.5">
                <div className="text-sm font-bold text-[#102027]">
                  1. Faça o PIX · 2. Informe seus dados para liberar o código
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#31424B] mb-1">
                    Seu nome completo *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex.: Dr. João Silva / Lab Dental"
                    className="w-full rounded-xl border border-[#DCDAD1] px-3.5 py-2.5 text-sm text-[#102027] focus:outline-none focus:border-[#0D5C63]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#31424B] mb-1">
                      WhatsApp *
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="(21) 99999-9999"
                      className="w-full rounded-xl border border-[#DCDAD1] px-3.5 py-2.5 text-sm text-[#102027] focus:outline-none focus:border-[#0D5C63]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#31424B] mb-1">
                      E-mail
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="contato@seulab.com"
                      className="w-full rounded-xl border border-[#DCDAD1] px-3.5 py-2.5 text-sm text-[#102027] focus:outline-none focus:border-[#0D5C63]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#31424B] mb-1">
                    Nome do Laboratório / Estúdio CAD
                  </label>
                  <input
                    type="text"
                    value={studioName}
                    onChange={(e) => setStudioName(e.target.value)}
                    placeholder="Ex.: Estúdio Prótese Digital"
                    className="w-full rounded-xl border border-[#DCDAD1] px-3.5 py-2.5 text-sm text-[#102027] focus:outline-none focus:border-[#0D5C63]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#31424B] mb-1">
                    Observação / ID do comprovante PIX (opcional)
                  </label>
                  <input
                    type="text"
                    value={receiptNote}
                    onChange={(e) => setReceiptNote(e.target.value)}
                    placeholder="Ex.: PIX pago às 14:32 pelo Banco Inter"
                    className="w-full rounded-xl border border-[#DCDAD1] px-3.5 py-2.5 text-sm text-[#102027] focus:outline-none focus:border-[#0D5C63]"
                  />
                </div>

                {error && (
                  <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700 font-medium">
                    {error}
                  </div>
                )}

                <div className="pt-1 space-y-2">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#0D5C63] hover:bg-[#094146] disabled:opacity-60 text-white font-bold text-sm transition cursor-pointer"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Registrando solicitação...
                      </>
                    ) : (
                      <>
                        <KeyRound className="w-4 h-4" />
                        Já fiz o PIX — Solicitar Código Único
                      </>
                    )}
                  </button>

                  {order?.status === 'rejected' && (
                    <p className="text-xs text-red-600 text-center">
                      Pedido anterior não aprovado. Envie novamente ou fale no WhatsApp.
                    </p>
                  )}
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
