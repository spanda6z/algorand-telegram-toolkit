import type { AssetSnapshot } from '../../engine/assets/service.js';

function fmtNum(n: number | null | undefined, digits = 4): string {
  if (n == null || !Number.isFinite(n)) return '—';
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(2) + 'M';
  if (n >= 1_000) return (n / 1_000).toFixed(2) + 'K';
  if (n >= 1) return n.toFixed(digits);
  if (n >= 0.0001) return n.toFixed(6);
  return n.toExponential(2);
}

function shortAddr(a: string | null | undefined): string {
  if (!a) return '—';
  return a.slice(0, 6) + '…' + a.slice(-4);
}

export function buildScanReport(s: AssetSnapshot): string {
  const lines: string[] = [];

  lines.push(`*${escapeMd(s.name)}* (${escapeMd(s.unitName || '—')})`);
  lines.push(`ASA \`${s.assetId}\``);
  lines.push('');
  lines.push(`💰 Price: *${fmtNum(s.priceAlgo)} ALGO*`);
  lines.push(`📊 MCap: *${fmtNum(s.marketCapAlgo)} ALGO*`);
  lines.push(`💧 Liq (est): *${fmtNum(s.liquidityAlgo)} ALGO*`);
  lines.push(`🎯 Confidence: ${(s.confidence * 100).toFixed(0)}%`);
  lines.push('');
  lines.push(`🛡️ Grade: *${s.grade}* (${s.rug.score}/100)`);
  if (s.reasons.length) {
    for (const r of s.reasons) {
      lines.push(`  • ${escapeMd(r)}`);
    }
  } else {
    lines.push('  • Clean on checked rules');
  }
  lines.push('');
  lines.push(`👤 Creator: \`${shortAddr(s.creator)}\`);
  lines.push(`🔒 Freeze: ${s.freeze ? 'YES' : 'no'} | Clawback: ${s.clawback ? 'YES' : 'no'}`);
  lines.push(`⚙️ Manager: ${s.manager ? 'YES' : 'no'} | Reserve: ${s.reserve ? 'YES' : 'no'}`);

  return lines.join('\n');
}

function escapeMd(text: string): string {
  return text.replace(/([_*\[\]()~`>#+=|{}.!-])/g, '\\$1');
}

export function buildInlineKeyboard(s: AssetSnapshot) {
  return {
    inline_keyboard: [
      [
        { text: '📈 Chart', url: s.chartUrl },
        { text: '🔄 Swap', url: s.swapUrl },
      ],
      [
        { text: '🔍 Explorer', url: s.explorerUrl },
        { text: '⭐ Watch', callback_data: `watch:${s.assetId}` },
      ],
    ],
  };
}
