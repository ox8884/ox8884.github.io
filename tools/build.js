// node tools/build.js — writes /ko/, /es/ and /pt/ from index.html and the words in game.js, plus sitemap.xml.
// Run it after changing either file. Search engines and link previews (KakaoTalk, WhatsApp) read these pages without running scripts.
const fs = require('fs'), path = require('path'), vm = require('vm')
const root = path.join(__dirname, '..')
const read = file => fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n')
const script = read('game.js')
const words = vm.runInNewContext(script.slice(0, script.indexOf('const ROOT =')) + ';translations')
const page = read('index.html')
const SITE = 'https://ox8884.github.io/'
const VIDEO = { ko:'plbvDxHwQg4', es:'311jvKme1Go', pt:'S-1T3YJs0-w' }
const HEAD = {
  ko: { lang:'ko-KR', og:'ko_KR', name:'프리킥 축구: 읽히지 않는 한 방', title:'프리킥 축구: 읽히지 않는 한 방 | 안드로이드 프리킥 게임',
    description:'내 슛을 기억하는 키퍼를 상대로 브라우저에서 바로 프리킥을 차 보세요. 휘게 끌면 공이 벽을 돌아갑니다. 전체 게임은 안드로이드에서 무료이고 오프라인으로도 할 수 있습니다.',
    share:'어디로 차는지 기억하는 키퍼와 다섯 번의 승부. 설치 없이 바로 차 볼 수 있어요.', alt:'구석으로 휘는 프리킥을 향해 몸을 날리는 골키퍼' },
  es: { lang:'es-419', og:'es_LA', name:'Free Kick: Tiro Libre Fútbol', title:'Free Kick: Tiro Libre Fútbol | Juego de tiros libres para Android',
    description:'Cobra un tiro libre aquí mismo, en tu navegador, contra un portero que recuerda tus tiros. Luego juega FREEKICK gratis en Android, incluso sin conexión.',
    share:'Cinco tiros contra un portero que recuerda hacia dónde pateas. Pruébalo en tu navegador.', alt:'Un portero se estira para alcanzar un tiro libre que va al ángulo.' },
  pt: { lang:'pt-BR', og:'pt_BR', name:'Free Kick: Cobrança de Falta', title:'Free Kick: Cobrança de Falta | Jogo de falta para Android',
    description:'Bata uma falta aqui mesmo, no navegador, contra um goleiro que lembra dos seus chutes. Depois jogue FREEKICK grátis no Android, até offline.',
    share:'Cinco cobranças contra um goleiro que lembra onde você bate. Jogue no navegador, sem instalar nada.', alt:'Um goleiro se estica para alcançar uma falta que vai no ângulo.' }
}
const esc = text => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

function localize(code) {
  const copy = words[code], head = HEAD[code], here = SITE + code + '/'
  const word = key => { const w = key.split('.').reduce((at, k) => at?.[k], copy); if (typeof w !== 'string') throw Error(code + ' has no ' + key); return w }
  let html = page
  const swap = (from, to) => { const next = html.replace(from, to); if (next === html) throw Error(code + ': nothing to change for ' + from); html = next }
  swap('<html lang="en">', `<html lang="${head.lang}" data-locale="${code}">`)
  swap(/<title>.*?<\/title>/, () => `<title>${esc(head.title)}</title>`)
  const meta = (key, value) => swap(new RegExp(`(<meta (?:name|property)="${key}" content=")[^"]*`), (_, start) => start + esc(value))
  meta('description', head.description)
  meta('og:url', here); meta('og:locale', head.og); meta('og:title', head.name); meta('og:description', head.share)
  meta('og:image', SITE + 'media/cover-' + code + '.jpg'); meta('og:image:alt', head.alt)
  swap(`<link rel="canonical" href="${SITE}">`, `<link rel="canonical" href="${here}">`)
  swap(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/, (_, json) => {
    const data = JSON.parse(json)
    data.name = head.name; data.url = here; data.description = head.description
    data.trailer.name = head.name; data.trailer.description = copy.lead
    data.trailer.thumbnailUrl = SITE + 'media/cover-' + code + '.jpg'
    data.trailer.contentUrl = SITE + 'media/trailer-' + code + '.mp4'
    data.trailer.embedUrl = 'https://www.youtube-nocookie.com/embed/' + VIDEO[code]
    return '<script type="application/ld+json">\n' + JSON.stringify(data, null, 1) + '\n</script>'
  })
  html = html.replace(/(<(\w+)\b[^>]*\bdata-t="([^"]+)"[^>]*>)[^<]*(<\/\2>)/g, (_, open, tag, key, close) => open + esc(word(key)) + close)
  html = html.replace(/<[^>]*\bdata-label="([^"]+)"[^>]*>/g, (tag, key) => tag.replace(/aria-label="[^"]*"/, `aria-label="${esc(word(key))}"`))
  html = html.replace(/<[^>]*\bdata-alt="([^"]+)"[^>]*>/g, (tag, key) => tag.replace(/ alt="[^"]*"/, ` alt="${esc(word(key))}"`))
  const kick = copy.kick
  swap('<span>Five kicks.</span> <em>He remembers.</em>', `<span>${kick.leadLine}</span> <em>${kick.endLine}</em>`)
  swap(/<h3>Drag the ball\.<\/h3>\s*<p>[^<]*<\/p>/, `<h3>${kick.ready[0]}</h3>\n        <p>${kick.ready[1]}</p>`)
  swap('<span>Challenge a friend</span>', `<span>${kick.dare}</span>`)
  const [, first, about] = copy.slides.replay
  swap(/<h3>See how it bent\.<\/h3>\s*<p>[^<]*<\/p>/, `<h3>${first}</h3>\n          <p>${about}</p>`)
  html = html.replace(/(<button data-slide="(\w+)"[^>]*>(?:<i class="play"><\/i>)?)[^<]*/g, (_, open, name) => open + copy.slides[name][0])
  swap('src="img/replay-1280.webp"', `src="img/${code}-replay-1280.webp"`)
  html = html.replaceAll('watch?v=tk0HOOm7crM', 'watch?v=' + VIDEO[code])
  html = html.replace(/((?:src|href)=")(?=(?:img|media|fonts|game|kick)[/.])/g, '$1../').replace(/((?:srcset)=")([^"]*)/g, (_, start, list) => start + list.replace(/img\//g, '../img/'))
  return html
}

const pages = Object.fromEntries(Object.keys(HEAD).map(code => [code + '/index.html', localize(code)]))
pages['sitemap.xml'] = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.w3.org/2000/sitemaps/0.9">
${['', 'ko/', 'es/', 'pt/', 'freekick-privacy/'].map(p => `  <url><loc>${SITE}${p}</loc></url>`).join('\n')}
</urlset>
`
let stale = false
for (const [file, text] of Object.entries(pages)) {
  const out = path.join(root, file)
  if (process.argv.includes('--check')) { if (!fs.existsSync(out) || read(file) !== text) { stale = true; console.log('stale: ' + file) } continue }
  fs.mkdirSync(path.dirname(out), { recursive:true })
  fs.writeFileSync(out, text)
  console.log(file, text.length)
}
process.exitCode = stale ? 1 : 0
