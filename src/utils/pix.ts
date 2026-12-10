import QRCode from 'qrcode';

function stripAccents(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9\s.\-]/g, '')
    .trim();
}

function emvField(id: string, value: string): string {
  const len = value.length.toString().padStart(2, '0');
  return `${id}${len}${value}`;
}

function crc16Ccitt(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function buildPixBrCode(params: {
  pixKey: string;
  merchantName: string;
  merchantCity?: string;
  amount?: number;
  txId?: string;
}): string {
  const key = params.pixKey.trim();
  if (!key) return '';

  const name = (stripAccents(params.merchantName) || 'FLUXO CAD').slice(0, 25);
  const city = (stripAccents(params.merchantCity || 'BRASIL') || 'BRASIL').slice(0, 15);
  const txId = (params.txId || 'FLUXOCAD').replace(/[^a-zA-Z0-9]/g, '').slice(0, 25) || '***';

  const merchantAccount = emvField('00', 'br.gov.bcb.pix') + emvField('01', key);
  const parts = [
    emvField('00', '01'),
    emvField('26', merchantAccount),
    emvField('52', '0000'),
    emvField('53', '986'),
  ];

  if (params.amount && Number.isFinite(params.amount) && params.amount > 0) {
    parts.push(emvField('54', params.amount.toFixed(2)));
  }

  parts.push(
    emvField('58', 'BR'),
    emvField('59', name),
    emvField('60', city),
    emvField('62', emvField('05', txId))
  );

  const withoutCrc = parts.join('') + '6304';
  return withoutCrc + crc16Ccitt(withoutCrc);
}

export async function generatePixQrDataUrl(brCode: string): Promise<string> {
  if (!brCode) return '';
  return QRCode.toDataURL(brCode, {
    width: 240,
    margin: 1,
    color: {
      dark: '#0D2B30',
      light: '#FFFFFF',
    },
  });
}
