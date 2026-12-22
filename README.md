# Leads na nuvem

Busca leads sozinha, sem o computador ligado, e mantém o site de listas atualizado.

- **Rodada completa às 7h (Brasília)** e **vigia às 10h30, 14h30 e 18h30** (`.github/workflows/rodada.yml`).
  A rodada busca licitações (PNCP), hospitais (CNES) e empresas no Google Maps, gera as duas listas e grava aqui.
- **As empresas novas vão para https://aureonleads.vercel.app** no fim de cada rodada (`mandar_novos.mjs`). Só acrescenta: não tira nem
  muda as que já estão lá, e deixa de fora telefone repetido e empresa fora do RS. Não usa senha (passe OIDC do GitHub).
  `netlify/`, `netlify.toml` e as páginas em `publicar/` são do site antigo, que saiu do ar em 22/12/2026.
- **Reposição:** quando uma lista tem 50 leads ou menos sem ver, a rodada faz 60 pesquisas em vez de 15.
  A conta usa as marcas de "enviado" e "visto" do site (`repor.py`).
- Se o Google pedir verificação de robô, a coleta para e não tenta contornar; a próxima rodada continua do mesmo ponto.
- **Registro:** em Actions, abra a execução e baixe `rodada-log`. O estado fica nos arquivos `sites/dados/` e `hospitalar/dados/`.

`teste-maps.yml` é um teste manual: confere se o Google responde para a nuvem (Chrome e scraper kit).

Plano grátis do GitHub: 2.000 minutos por mês em repositório privado. A rodada completa leva uns 40 minutos.
