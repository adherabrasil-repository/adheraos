// One-time release adapter for a Vercel redeploy whose original source
// predates /api/adhera-news. Run from site/ during the install step only.
// A normal deployment of d0778f4 already discovers the API and needs no adapter.
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'

const ref = 'd0778f4031ad7d2e56af47a243163f544d01a37c'
const read = path => readFileSync(path, 'utf8')
const gate = read('middleware.js')
assert.equal(createHash('sha256').update(gate).digest('hex'), '0521c31ef9b587787cc8931f1c044283146e62b14d3c93af5b13418cf30c1036')
assert.match(gate, /return next\(\);/)
assert.match(gate, /return applyNoStoreHeaders\(next\(\)\);/)

function releaseFile(path, sha) {
  const src = 'https://raw.githubusercontent.com/primagops-art/adheraos/' + ref + '/site/' + path
  const data = execFileSync('curl', ['-fsS', '--retry', '2', '--max-time', '25', src], {maxBuffer: 4194304})
  assert.equal(createHash('sha256').update(data).digest('hex'), sha)
  console.log(path, 'SHA-256 OK', ref)
  return data.toString('utf8')
}
const portal = releaseFile('portal.html', 'a7b65f51b4589e193b267b0e1816ede32ca66e5784105a6a6089d135726a92c7')
const news = releaseFile('api/adhera-news.js', '2a7959ee3b4c75ffcc00db3c82ab506298ae550d345f0fc7335a72fa1c78f4c6')
assert.ok(news.includes('export default async function handler'))
// Route the feed only where the existing middleware would pass the request
// through. Keep the public routes, login, session validation and denials intact.
const routed = gate
  .replace('return next();', 'return serveNewsOrNext(request);')
  .replace('return applyNoStoreHeaders(next());', 'return applyNoStoreHeaders(await serveNewsOrNext(request));')
const adapter = `
async function serveNewsOrNext(request) {
  const url = new URL(request.url)
  if (url.pathname !== '/api/adhera-news') return next()
  const region = url.searchParams.get('region')
  if (request.method !== 'GET' || !regions.includes(region)) {
    return Response.json([], {status: 400})
  }
  return Response.json(await readNews(region), {headers: {'Cache-Control': 'private, no-store'}})
}
`
writeFileSync('portal.html', portal)
writeFileSync('middleware.js', routed + '\n' + news.split('export default async function handler')[0] + adapter)
execFileSync(process.execPath, ['--check', 'middleware.js'])
console.log('Portal release ready. News routed after access checks.')
