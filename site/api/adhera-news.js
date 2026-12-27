// Os pedidos ao agregador contêm apenas a edição pública, sem dados do cliente.
const regions='AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'.split(' ')
const markets={BR:'pt-BR/pt-419',PT:'pt-PT/pt-150',GB:'en-GB/en',US:'en-US/en',IN:'en-IN/en',AU:'en-AU/en',CA:'en-CA/en',NZ:'en-NZ/en',IE:'en-IE/en',ZA:'en-ZA/en',NG:'en-NG/en',PH:'en-PH/en',SG:'en-SG/en',FR:'fr/fr',DE:'de/de',AT:'de-AT/de',CH:'de-CH/de',IT:'it/it',ES:'es/es',JP:'ja/ja',KR:'ko/ko',IL:'he/he',ID:'id/id',PL:'pl/pl',NL:'nl/nl',BE:'fr-BE/fr',SE:'sv/sv',NO:'no/no',DK:'da/da',FI:'fi/fi',GR:'el/el',TR:'tr/tr',TW:'zh-TW/zh-Hant',HK:'zh-HK/zh-Hant',EG:'ar/ar',SA:'ar/ar',AE:'ar/ar',TH:'th/th',UA:'uk/uk',VN:'vi/vi',RO:'ro/ro',CZ:'cs/cs'}
for(const c of 'AR MX CO PE CL VE'.split(' '))markets[c]='es-419/es-419'
const geoNames=new Intl.DisplayNames(['pt-BR'],{type:'region'})
function newsURL(code,rss=false,topic=''){
 const edition=markets[code]
 const [hl,lang]=(edition||markets.BR).split('/')
 const search=!edition||topic
 const link=new URL('https://news.google.com'+(rss?'/rss':'')+(search?'/search':rss?'':'/home'))
 const gl=edition?code:'BR'
 for(const [k,v] of Object.entries({hl,gl,ceid:gl+':'+lang}))link.searchParams.set(k,v)
 if(search)link.searchParams.set('q',[geoNames.of(code),topic,'when:1d'].filter(Boolean).join(' '))
 return link.href
}
const zones={BR:'America/Sao_Paulo',PT:'Europe/Lisbon',US:'America/New_York',CA:'America/Toronto',GB:'Europe/London',MX:'America/Mexico_City',CL:'America/Santiago',AR:'America/Argentina/Buenos_Aires',PE:'America/Lima',CO:'America/Bogota',VE:'America/Caracas',BO:'America/La_Paz',PY:'America/Asuncion',UY:'America/Montevideo',AO:'Africa/Luanda',MZ:'Africa/Maputo',CV:'Atlantic/Cape_Verde',AU:'Australia/Sydney',NZ:'Pacific/Auckland',CN:'Asia/Shanghai',JP:'Asia/Tokyo',KR:'Asia/Seoul',TW:'Asia/Taipei',HK:'Asia/Hong_Kong',IN:'Asia/Kolkata',DE:'Europe/Berlin',FR:'Europe/Paris',IT:'Europe/Rome',ES:'Europe/Madrid',NL:'Europe/Amsterdam',CH:'Europe/Zurich',BE:'Europe/Brussels',ZA:'Africa/Johannesburg',AE:'Asia/Dubai',SG:'Asia/Singapore',IE:'Europe/Dublin',RU:'Europe/Moscow',EG:'Africa/Cairo',SA:'Asia/Riyadh',IL:'Asia/Jerusalem',TR:'Europe/Istanbul'}
function dayOf(t,tz){return new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit'}).format(t)}
// server
function decodeXml(value){
 return value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/&(amp|quot|lt|gt|apos|#x[\da-f]+|#\d+);/gi,(_,k)=>{
  const n=k[0]==='#'?Number(k[1]==='x'?'0'+k.slice(1):k.slice(1)):NaN
  return Number.isInteger(n)&&n>0&&n<=1114111?String.fromCodePoint(n):({amp:'&',quot:'"',lt:'<',gt:'>',apos:"'"})[k]||''
 }).replace(/\s+/g,' ').trim()
}
function stories(xml,code,now=Date.now(),agency=false){
 const items=[],recent=[],extra=[],sources=new Set(),tz=zones[code],today=dayOf(now,tz)
 for(const match of xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)){
  const field=key=>decodeXml(match[1].match(new RegExp('<'+key+'\\b[^>]*>([\\s\\S]*?)</'+key+'>','i'))?.[1]||'')
  const stamp=Date.parse(field('pubDate')),source=agency?'Agência Brasil':field('source'),url=field('link')
  if(!source||source.length>100||!Number.isFinite(stamp)||stamp>now+60000||now-stamp>86400000||(agency?!url.startsWith("https://agenciabrasil.ebc.com.br/"):!/^https:\/\/news\.google\.com\/(?:rss\/)?articles\//.test(url)))continue
  let title=field('title')
  if(title.endsWith(' - '+source))title=title.slice(0,-3-source.length)
  if(!title||title.length>260||items.concat(recent,extra).some(x=>x.title===title))continue
  if(!agency&&sources.has(source)){if(extra.length<10)extra.push({title,url,source,stamp});continue}
  if(dayOf(stamp,tz)===today){items.push({title,url,source,stamp});sources.add(source)}else if(recent.length<10)recent.push({title,url,source,stamp})
  if(items.length===10)break
 }
 return items.concat(extra,recent).slice(0,10)
}
const editions=new Map()
async function readNews(code){
 if(!regions.includes(code))return []
 const hit=editions.get(code)
 if(hit&&Date.now()<hit.until)return hit.items
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),2900)
 async function loadSource(agency){
  try{
   const url=agency?'https://agenciabrasil.ebc.com.br/rss/ultimasnoticias/feed.xml':newsURL(code,true)
   const res=await fetch(url,{signal:ctrl.signal,redirect:'error',headers:{Accept:'application/rss+xml, application/xml'}})
   if(!res.ok)return []
   return stories(await res.text(),code,Date.now(),agency)
  }catch{return []}
 }
 try{
  const primary=loadSource(false)
  const secondary=code==='BR'?loadSource(true):[]
  const google=await primary
  const other=google.length<10?await secondary:[]
  const items=google.concat(other.filter(item=>!google.some(g=>g.title===item.title))).sort((a,b)=>b.stamp-a.stamp).slice(0,10)
  if(items.length)editions.set(code,{until:Date.now()+180000,items})
  return items
 }finally{clearTimeout(timer);ctrl.abort()}
}

export default async function handler(req,res){
 const code=req.query.region
 if(req.method!=='GET'||!regions.includes(code))return res.status(400).json([])
 const items=await readNews(code)
 res.setHeader("Cache-Control","private, max-age="+(items.length?180:15))
 return res.status(200).json(items)
}