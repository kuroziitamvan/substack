require('dotenv').config();
const { Telegraf } = require('telegraf');
const { getSubstackPost } = require('./scraper');
const { makeVintageImage } = require('./generator');
if (!process.env.BOT_TOKEN) { console.error('BOT_TOKEN belum diisi di .env'); process.exit(1); }
const bot = new Telegraf(process.env.BOT_TOKEN);
bot.start(ctx => ctx.reply('Vintage Substack Generator\n\nKirim link post Substack publik. Bot membuat gambar kutipan vintage untuk IG Story ukuran 1080x1920.\n\nKutipan singkat akan disertai kredit penulis dan tautan sumber.'));
bot.help(ctx => ctx.reply('Kirim URL postingan Substack publik untuk membuat gambar vintage.'));
bot.on('text', async ctx => {
  const url = ctx.message.text.trim();
  if (!/^https?:\/\//i.test(url)) return ctx.reply('Kirim link yang diawali https://');
  const status = await ctx.reply('Sedang membaca post dan membuat desain vintage...');
  try {
    const post = await getSubstackPost(url);
    const image = await makeVintageImage(post);
    await ctx.replyWithPhoto({ source: image, filename: 'substack-vintage.png' }, {
      caption: '✦ ' + post.title + '\nBy ' + post.author + '\nSumber: ' + post.url,
      reply_to_message_id: ctx.message.message_id
    });
    await ctx.telegram.deleteMessage(ctx.chat.id, status.message_id).catch(() => {});
  } catch (error) {
    await ctx.telegram.editMessageText(ctx.chat.id, status.message_id, undefined,
      'Gagal memproses link: ' + error.message + '\nPastikan post bersifat publik dan berasal dari Substack.'
    ).catch(() => ctx.reply('Gagal memproses link: ' + error.message));
  }
});
bot.catch((err, ctx) => { console.error('Bot error:', err); ctx.reply('Terjadi error saat memproses permintaan.').catch(() => {}); });
bot.launch();
console.log('Substack Vintage Bot is running...');
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
