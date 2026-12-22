// Manda para o site as empresas que a busca achou e que ele ainda não tem. Só acrescenta: as que já estão lá não mudam.
// Uso: node mandar_novos.mjs [--so-contar] [--site https://...]
// Quem prova que o pedido vem desta rotina é o passe do GitHub Actions (permissão id-token no rodada.yml); não há senha.
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const args = process.argv.slice(2), i = args.indexOf("--site");
const SITE = i >= 0 ? args[i + 1] : "https://aureonleads.vercel.app";
const LISTAS = { sites: ["sites", "leads"], equip: ["equipamentos", "empresas"] };

// de fora do Brasil o Google às vezes devolve "Ipanema" do Rio numa busca de Porto Alegre: vale o ponto no mapa
export function noRS(l) {
  const p = (l.maps || "").match(/!3d(-?[\d.]+)!4d(-?[\d.]+)/);
  return p ? +p[1] >= -33.8 && +p[1] <= -27 && +p[2] >= -57.7 && +p[2] <= -49.6 : /^5[1345]/.test(l.digitos);
}
export function novas(noAr, achadas, hoje) {
  const ids = new Set(noAr.map(l => l.id)), tels = new Set(noAr.map(l => l.digitos));
  return achadas.filter(l => l.digitos && !ids.has(l.id) && !tels.has(l.digitos) && noRS(l) && ids.add(l.id) && tels.add(l.digitos)).map(l => ({ ...l, visto_em: hoje }));
}

async function passe() {
  const { ACTIONS_ID_TOKEN_REQUEST_URL: url, ACTIONS_ID_TOKEN_REQUEST_TOKEN: chave } = process.env;
  if (!url) throw new Error("só o GitHub Actions pode mandar (use --so-contar para testar)");
  const r = await fetch(`${url}&audience=aureonleads`, { headers: { authorization: `Bearer ${chave}` } });
  if (!r.ok) throw new Error(`o GitHub não deu o passe (${r.status})`);
  return (await r.json()).value;
}

async function mandar(lista) {
  const [arq, campo] = LISTAS[lista], url = `${SITE}/api/leads?lista=${lista}`;
  const achadas = JSON.parse(readFileSync(new URL(`publicar/dados/${arq}.json`, import.meta.url)))[campo];
  const r = await fetch(`${url}&t=${Date.now()}`, { signal: AbortSignal.timeout(30000) });   // t: fura a cópia de um minuto
  if (!r.ok) throw new Error(`não consegui ler a lista no ar (${r.status})`);
  const d = await r.json(), antes = d[campo].length, agora = new Date(Date.now() - 3 * 3600e3).toISOString();   // hora de Brasília
  const entram = novas(d[campo], achadas, agora.slice(0, 10));
  console.log(`${lista}: ${antes} no site, ${achadas.length} na busca, ${entram.length} novas`);
  if (!entram.length || args.includes("--so-contar")) return;
  d[campo].push(...entram); d[campo].sort((a, b) => (b.pontos || 0) - (a.pontos || 0)); d.atualizado = agora.slice(0, 16);
  const p = await fetch(url, { method: "POST", headers: { "content-type": "application/octet-stream", authorization: `Bearer ${await passe()}` }, body: gzipSync(JSON.stringify(d), { level: 9 }), signal: AbortSignal.timeout(60000) });
  if (!p.ok) throw new Error(`o site recusou (${p.status}): ${(await p.text()).slice(0, 200)}`);
  console.log(`${lista}: ${(await p.json()).n} empresas no site`);
}

if (process.argv[1]?.endsWith("mandar_novos.mjs")) for (const lista of Object.keys(LISTAS)) {
  try { await mandar(lista); } catch (e) { console.log(`${lista}: ${e.message}`); process.exitCode = 1; }
}
