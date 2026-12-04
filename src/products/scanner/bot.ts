import { Bot, InlineKeyboard } from 'grammy';
import { env } from '../../config/index.js';
import { logger } from '../../lib/logger.js';
import { getAssetSnapshot, resolveAssetInput } from '../../engine/assets/service.js';
import { buildScanReport, buildInlineKeyboard } from './report.js';

if (!env.TELEGRAM_BOT_TOKEN_SCANNER) {
  console.error('TELEGRAM_BOT_TOKEN_SCANNER is required');
  process.exit(1);
}

const bot = new Bot(env.TELEGRAM_BOT_TOKEN_SCANNER);

bot.command('start', async (ctx) => {
  await ctx.reply(
    'Algorand Scanner Bot\n\n' +
      'Commands:\n' +
      '/scan <ASA ID> – full report\n' +
      '/holders <ASA ID> – (coming soon)\n' +
      '/lp <ASA ID> – (coming soon)\n' +
      '/creator <ASA ID> – (coming soon)\n' +
      '/watch <ASA ID> – (coming soon)\n' +
      '/trending – (coming soon)\n' +
      '/new – (coming soon)\n\n' +
      'Read-only. Never asks for keys or funds.',
    { parse_mode: 'Markdown' }
  );
});

bot.command('help', async (ctx) => {
  await ctx.reply('Use /scan <ASA ID> for a compact report with grade and links.');
});

bot.command('scan', async (ctx) => {
  const arg = ctx.match?.trim();
  if (!arg) {
    await ctx.reply('Usage: /scan <ASA ID>\nExample: /scan 31566704');
    return;
  }

  const assetId = await resolveAssetInput(arg);
  if (assetId == null) {
    await ctx.reply('Please provide a numeric ASA ID. Ticker search comes in a later update.');
    return;
  }

  const status = await ctx.reply(`Scanning ASA ${assetId}…`);

  try {
    const start = Date.now();
    const snap = await getAssetSnapshot(assetId);
    const ms = Date.now() - start;

    if (!snap) {
      await ctx.api.editMessageText(ctx.chat!.id, status.message_id, `Asset ${assetId} not found.`);
      return;
    }

    const text = buildScanReport(snap) + `\n\n_⏱ ${ms}ms_`;
    const keyboard = buildInlineKeyboard(snap);

    await ctx.api.editMessageText(ctx.chat!.id, status.message_id, text, {
      parse_mode: 'Markdown',
      reply_markup: keyboard,
    });
  } catch (err) {
    logger.error({ err, assetId }, 'scan failed');
    await ctx.api.editMessageText(
      ctx.chat!.id,
      status.message_id,
      `Failed to scan ${assetId}. Try again in a moment.`
    );
  }
});

// Placeholder handlers so commands exist
for (const cmd of ['holders', 'lp', 'creator', 'watch', 'trending', 'new'] as const) {
  bot.command(cmd, async (ctx) => {
    await ctx.reply(`/${cmd} is coming in the next iteration. /scan already works.`);
  });
}

bot.on('callback_query:data', async (ctx) => {
  const data = ctx.callbackQuery.data;
  if (data.startsWith('watch:')) {
    const id = data.slice(6);
    await ctx.answerCallbackQuery({ text: `Watch list for ${id} coming soon` });
  } else {
    await ctx.answerCallbackQuery();
  }
});

bot.catch((err) => {
  logger.error({ err: err.error }, 'Bot error');
});

logger.info('Scanner bot starting…');
bot.start({
  onStart: (info) => logger.info({ username: info.username }, 'Scanner bot online'),
});
