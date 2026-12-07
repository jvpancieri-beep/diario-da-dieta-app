// Baixa do Open Food Facts os produtos vendidos no Brasil com tabela nutricional e gera mercado.json (compacto).
// Licença dos dados: ODbL (Open Food Facts). Roda no GitHub Actions (o ambiente do Claude não acessa o OFF).
const fs = require('fs');
const UA = 'DiarioDaDieta/1.0 (app pessoal; github.com/jvpancieri-beep)';
const campos = 'code,product_name,product_name_pt,brands,nutriments,serving_quantity,quantity,unique_scans_n,categories_tags';
const esperar = (ms) => new Promise(r => setTimeout(r, ms));
const num = (x) => { const n = parseFloat(x); return isFinite(n) ? n : null; };
(async () => {
  const vistos = new Map(); let total = 0;
  for (let page = 1; page <= Number(process.env.PAGINAS || 60); page++) {
    const url = `https://world.openfoodfacts.org/api/v2/search?countries_tags_en=brazil&page_size=500&page=${page}&sort_by=unique_scans_n&fields=${campos}`;
    let j = null;
    for (let t = 0; t < 4 && !j; t++) { try { const r = await fetch(url, { headers: { 'User-Agent': UA } }); if (r.ok) j = await r.json(); else { console.log('http', r.status); await esperar(15000); } } catch (e) { console.log('erro', e.message); await esperar(15000); } }
    if (!j || !j.products || !j.products.length) { console.log('fim na página', page); break; }
    total += j.products.length;
    for (const p of j.products) {
      const n = p.nutriments || {}; const nome = String(p.product_name_pt || p.product_name || '').trim().replace(/\s+/g, ' ');
      const marca = String(p.brands || '').split(',')[0].trim();
      let k = num(n['energy-kcal_100g']); if (k == null && num(n.energy_100g) != null) k = num(n.energy_100g) / 4.184;
      const pr = num(n.proteins_100g), c = num(n.carbohydrates_100g), g = num(n.fat_100g), f = num(n.fiber_100g);
      if (!nome || nome.length < 3 || k == null || pr == null || c == null || g == null) continue;
      if (k < 0 || k > 900 || pr < 0 || pr > 100 || c < 0 || c > 100 || g < 0 || g > 100 || pr + c + g > 105) continue;
      const calc = 4 * pr + 4 * c + 9 * g; if (k > 30 && Math.abs(calc - k) / k > 0.35) continue; // tabela incoerente
      const chave = (nome + '|' + marca).toLowerCase(); if (vistos.has(chave)) continue;
      let porc = num(p.serving_quantity); if (!porc || porc <= 0 || porc > 1000) porc = null;
      vistos.set(chave, [String(p.code || ''), nome.slice(0, 70), marca.slice(0, 30), Math.round(k), +pr.toFixed(1), +c.toFixed(1), +g.toFixed(1), f == null ? 0 : +f.toFixed(1), porc ? Math.round(porc) : 0]);
    }
    console.log('página', page, 'lidos', total, 'válidos', vistos.size);
    await esperar(7000);
  }
  const lista = [...vistos.values()];
  fs.mkdirSync('out', { recursive: true });
  fs.writeFileSync('out/mercado.json', JSON.stringify({ fonte: 'Open Food Facts (ODbL), produtos do Brasil', gerado: new Date().toISOString(), campos: ['codigo', 'nome', 'marca', 'kcal', 'p', 'c', 'g', 'fibra', 'porcao_g'], a: lista }));
  console.log('salvo', lista.length, 'produtos', fs.statSync('out/mercado.json').size, 'bytes');
})();
