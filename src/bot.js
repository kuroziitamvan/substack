require('dotenv').config();
const { Telegraf, Markup } = require('telegraf');
const { getSubstackPost } = require('./scraper');
const { makeVintageImage, makeScreenshotImage, makeFilmArchiveImage, makeTiredNoteImage } = require('./generator');
if (!process.env.BOT_TOKEN) { console.error('BOT_TOKEN belum diisi di .env'); process.exit(1); }

const bot = new Telegraf(process.env.BOT_TOKEN);
const pending = new Map();

const fontButtons = template => Markup.inlineKeyboard([
  [Markup.button.callback('✦ Rekomendasi · Avenir', 'font:' + template + ':avenir:')],
  [Markup.button.callback('SF Pro · Clean', 'font:' + template + ':sf:')],
  [Markup.button.callback('Helvetica Neue · Modern', 'font:' + template + ':avenir:')],
  [Markup.button.callback('Georgia · Editorial', 'font:' + template + ':georgia:')],
  [Markup.button.callback('Baskerville · Classic', 'font:' + template + ':baskerville:')],
  [Markup.button.callback('Garamond · Elegant', 'font:' + template + ':garamond:')],
  [Markup.button.callback('Courier · Typewriter', 'font:' + template + ':courier:')]
]);

bot.start(ctx => ctx.reply(
  'Substack Story Maker\n\nKirim link post atau Notes Substack publik. Pilih V1 Vintage, V2 Screenshot, atau V3 Film Archive, lalu pilih font.'
));
bot.help(ctx => ctx.reply('Kirim link Substack publik. Pilih template, lalu pilih font sebelum gambar dibuat.'));

bot.on('text', async ctx => {
  const url = ctx.message.text.trim();
  if (!/^https?:\/\//i.test(url)) return ctx.reply('Kirim link yang diawali https://');
  const status = await ctx.reply('Sedang membaca post Substack...');
  try {
    const post = await getSubstackPost(url);
    const id = String(Date.now()).slice(-9) + String(ctx.message.message_id);
    pending.set(ctx.chat.id + ':' + id, post);
    await ctx.telegram.editMessageText(
      ctx.chat.id, status.message_id, undefined,
      'Post berhasil dibaca.\n\nPenulis: ' + post.author + (post.handle ? ' (' + post.handle + ')' : '') +
      '\n\nPilih desain gambar:',
      Markup.inlineKeyboard([
        [Markup.button.callback('V1 · Vintage Paper', 'template:v1:' + id)],
        [Markup.button.callback('V2 · iPhone Screenshot', 'template:v2:' + id)],
        [Markup.button.callback('V3 · Film Archive', 'template:v3:' + id)],
        [Markup.button.callback('V4 · Tired Note', 'template:v4:' + id)]
      ])
    );
  } catch (error) {
    await ctx.telegram.editMessageText(ctx.chat.id, status.message_id, undefined,
      'Gagal memproses link: ' + error.message + '\nPastikan post bersifat publik.'
    ).catch(() => ctx.reply('Gagal memproses link: ' + error.message));
  }
});

bot.action(/^template:(v1|v2|v3|v4):(.+)$/, async ctx => {
  const template = ctx.match[1];
  const id = ctx.match[2];
  const post = pending.get(ctx.chat.id + ':' + id);
  if (!post) return ctx.answerCbQuery('Link sudah kedaluwarsa. Kirim ulang link Substack.');
  await ctx.answerCbQuery();
  const keyboard = Markup.inlineKeyboard([
    [Markup.button.callback('✦ Rekomendasi · Avenir', 'font:' + template + ':avenir:' + id)],
    [Markup.button.callback('SF Pro · Clean', 'font:' + template + ':sf:' + id)],
    [Markup.button.callback('Georgia · Editorial', 'font:' + template + ':georgia:' + id)],
    [Markup.button.callback('Baskerville · Classic', 'font:' + template + ':baskerville:' + id)],
    [Markup.button.callback('Garamond · Elegant', 'font:' + template + ':garamond:' + id)],
    [Markup.button.callback('Courier · Typewriter', 'font:' + template + ':courier:' + id)]
  ]);
  await ctx.editMessageText('Pilih font untuk ' + template.toUpperCase() + ':\n\nRekomendasi: Avenir untuk tampilan clean dan modern.', keyboard);
});

bot.action(/^font:(v1|v2|v3|v4):(sf|avenir|georgia|baskerville|garamond|courier):(.+)$/, async ctx => {
  const template = ctx.match[1];
  const font = ctx.match[2];
  const id = ctx.match[3];
  const key = ctx.chat.id + ':' + id;
  const post = pending.get(key);
  if (!post) return ctx.answerCbQuery('Link sudah kedaluwarsa. Kirim ulang link Substack.');
  await ctx.answerCbQuery('Membuat gambar...');
  await ctx.editMessageText('Sedang membuat ' + template.toUpperCase() + ' dengan font ' + font + '...');
  try {
    const image = template === 'v3'
      ? await makeFilmArchiveImage(post, font)
      : template === 'v2'
        ? await makeScreenshotImage(post, font)
        : template === 'v4'
          ? await makeTiredNoteImage(post, font)
          : await makeVintageImage(post, font);
    await ctx.replyWithPhoto(
      { source: image, filename: 'substack-' + template + '-' + font + '.png' },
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
