require('dotenv').config();
const { Telegraf, Markup } = require('telegraf');
const { getSubstackPost } = require('./scraper');
const { makeVintageImage, makeScreenshotImage } = require('./generator');
if (!process.env.BOT_TOKEN) { console.error('BOT_TOKEN belum diisi di .env'); process.exit(1); }

const bot = new Telegraf(process.env.BOT_TOKEN);
const pending = new Map();

bot.start(ctx => ctx.reply(
  'Substack Story Maker\n\nKirim link post atau Notes Substack publik. Setelah itu pilih template V1 Vintage atau V2 iPhone Screenshot.'
));
bot.help(ctx => ctx.reply('Kirim link Substack publik. Bot akan menampilkan pilihan template V1 dan V2.'));

bot.on('text', async ctx => {
  const url = ctx.message.text.trim();
  if (!/^https?:\/\//i.test(url)) return ctx.reply('Kirim link yang diawali https://');
  const status = await ctx.reply('Sedang membaca post Substack...');
  try {
    const post = await getSubstackPost(url);
    const id = String(Date.now()) + String(ctx.message.message_id);
    pending.set(ctx.chat.id + ':' + id, post);
    await ctx.telegram.editMessageText(
      ctx.chat.id,
      status.message_id,
      undefined,
      'Post berhasil dibaca.\n\nPenulis: ' + post.author + (post.handle ? ' (' + post.handle + ')' : '') +
      '\n\nPilih desain gambar:',
      Markup.inlineKeyboard([
        [Markup.button.callback('V1 · Vintage Paper', 'template:v1:' + id)],
        [Markup.button.callback('V2 · iPhone Screenshot', 'template:v2:' + id)]
      ])
    );
  } catch (error) {
    await ctx.telegram.editMessageText(ctx.chat.id, status.message_id, undefined,
      'Gagal memproses link: ' + error.message + '\nPastikan post bersifat publik.'
    ).catch(() => ctx.reply('Gagal memproses link: ' + error.message));
  }
});

bot.action(/^template:(v1|v2):(.+)$/, async ctx => {
  const version = ctx.match[1];
  const id = ctx.match[2];
  const key = ctx.chat.id + ':' + id;
  const post = pending.get(key);
  if (!post) return ctx.answerCbQuery('Link sudah kedaluwarsa. Kirim ulang link Substack.');
  await ctx.answerCbQuery('Membuat gambar...');
  await ctx.editMessageText('Sedang membuat template ' + version.toUpperCase() + '...');
  try {
    const image = version === 'v2' ? await makeScreenshotImage(post) : await makeVintageImage(post);
    await ctx.replyWithPhoto(
      { source: image, filename: 'substack-' + version + '.png' },
      { caption: '✦ ' + post.title + '\nBy ' + post.author + (post.handle ? ' ' + post.handle : '') + '\nSumber: ' + post.url }
    );
    pending.delete(key);
    await ctx.deleteMessage().catch(() => {});
  } catch (error) {
    await ctx.reply('Gagal membuat gambar: ' + error.message);
  }
});

bot.catch((err, ctx) => {
  console.error('Bot error:', err);
  if (ctx) ctx.reply('Terjadi error saat memproses permintaan.').catch(() => {});
});
bot.launch();
console.log('Substack Story Maker is running...');
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
