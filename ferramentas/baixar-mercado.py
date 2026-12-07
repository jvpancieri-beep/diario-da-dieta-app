# Baixa a exportação completa do Open Food Facts, fica só com produtos vendidos no Brasil que têm tabela
# nutricional coerente e gera mercado.json compacto. Dados: Open Food Facts (licença ODbL).
# Uso: curl -sL <csv.gz> | gunzip | (head -1; grep -F 'en:brazil') | python3 baixar-mercado.py > ...
import csv, sys, json, datetime
csv.field_size_limit(10**9)
sys.stdin.reconfigure(errors='replace')
r = csv.reader(sys.stdin, delimiter='\t', quoting=csv.QUOTE_NONE)
cab = next(r); ix = {c: i for i, c in enumerate(cab)}
def v(l, c):
    i = ix.get(c); return l[i] if i is not None and i < len(l) else ''
def num(x):
    try:
        n = float(x); return n if n == n else None
    except Exception: return None
vistos = {}; lidos = 0
for l in r:
    lidos += 1
    if 'en:brazil' not in v(l, 'countries_tags'): continue
    nome = ' '.join((v(l, 'product_name_pt') or v(l, 'product_name')).split())
    marca = v(l, 'brands').split(',')[0].strip()
    k = num(v(l, 'energy-kcal_100g'))
    if k is None and num(v(l, 'energy_100g')) is not None: k = num(v(l, 'energy_100g')) / 4.184
    p, c, g, f = num(v(l, 'proteins_100g')), num(v(l, 'carbohydrates_100g')), num(v(l, 'fat_100g')), num(v(l, 'fiber_100g'))
    if len(nome) < 3 or None in (k, p, c, g): continue
    if not (0 <= k <= 900 and 0 <= p <= 100 and 0 <= c <= 100 and 0 <= g <= 100 and p + c + g <= 105): continue
    calc = 4 * p + 4 * c + 9 * g
    if k > 30 and abs(calc - k) / k > 0.35: continue
    chave = (nome + '|' + marca).lower()
    scans = num(v(l, 'unique_scans_n')) or 0
    if chave in vistos and vistos[chave][0] >= scans: continue
    porc = num(v(l, 'serving_quantity'))
    if not porc or porc <= 0 or porc > 1000: porc = 0
    vistos[chave] = (scans, [v(l, 'code'), nome[:70], marca[:30], round(k), round(p, 1), round(c, 1), round(g, 1), round(f or 0, 1), round(porc)])
lista = [x[1] for x in sorted(vistos.values(), key=lambda x: -x[0])][:30000]
json.dump({'fonte': 'Open Food Facts (ODbL), produtos do Brasil', 'gerado': datetime.datetime.utcnow().isoformat() + 'Z',
           'campos': ['codigo', 'nome', 'marca', 'kcal', 'p', 'c', 'g', 'fibra', 'porcao_g'], 'a': lista},
          sys.stdout, ensure_ascii=False, separators=(',', ':'))
print(f'lidos {lidos}, válidos {len(vistos)}, salvos {len(lista)}', file=sys.stderr)
