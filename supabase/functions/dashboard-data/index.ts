import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2";
import { clientIp, ipPermitido } from "../_shared/allowed-ips.ts";
import { agregarLizy, type LizyComercial } from "./lizy.ts";

const GATEWAY = "https://connector-gateway.lovable.dev/google_sheets/v4/spreadsheets";
const PROPOSTAS_ID = "1jVafNaC-9xi_b2RDzSIIp73dohZQUGkkbNATf5Hwqbs";
const FATURAMENTO_ID = "1RB5PP1cxQcCjbGmbTYiAZcMxmMz9Ki2MQMJRbS4yA9I";
const META_MIN = 400000;
const META_MAX = 800000;
const USUARIAS_COMERCIAIS = new Set(["KAUANA.SILVA", "GIULIANA.FERREIRA", "JOSIANE.PAULA"]);
const MESES = ["JANEIRO","FEVEREIRO","MARÇO","ABRIL","MAIO","JUNHO","JULHO","AGOSTO","SETEMBRO","OUTUBRO","NOVEMBRO","DEZEMBRO"];

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

async function batchGet(id: string, ranges: string[], render = "FORMATTED_VALUE"): Promise<string[][][]> {
  const connectionKey = Deno.env.get("GOOGLE_SHEETS_API_KEY");
  if (!connectionKey) throw new Error("Conexão com Google Planilhas não configurada");
  const qs = ranges.map((r) => `ranges=${encodeURIComponent(r)}`).join("&");
  const url = `${GATEWAY}/${id}/values:batchGet?${qs}&valueRenderOption=${render}`;
  let lastErr = "";
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${Deno.env.get("LOVABLE_API_KEY")}`,
        "X-Connection-Api-Key": connectionKey,
      },
    });
    if (res.ok) {
      const data = await res.json();
      return (data.valueRanges ?? []).map((v: { values?: string[][] }) => v.values ?? []);
    }
    lastErr = `Sheets [${res.status}]: ${await res.text()}`;
    if (res.status !== 429 && res.status < 500) break;
    await new Promise((r) => setTimeout(r, 1200 * (attempt + 1)));
  }
  throw new Error(lastErr);
}

const UNIDADES = ["MATRIZ", "ELETRONICA", "FILIAL"];
const CACHE_MS = 5 * 60_000;
let cache: { at: number; body: unknown } | null = null;

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

async function loadStored(): Promise<{ at: number; body: unknown } | null> {
  try {
    const { data } = await db.from("dashboard_cache").select("body, updated_at").eq("id", "main").maybeSingle();
    return data ? { at: new Date(data.updated_at).getTime(), body: data.body } : null;
  } catch (e) {
    console.error("cache read:", e);
    return null;
  }
}

async function saveStored(body: unknown) {
  try {
    await db.from("dashboard_cache").upsert({ id: "main", body, updated_at: new Date().toISOString() });
  } catch (e) {
    console.error("cache write:", e);
  }
}

function toNumber(v: unknown): number {
  const s = typeof v === "number" ? null : String(v ?? "").replace(/[^\d,.-]/g, "").replace(/\./g, "").replace(",", ".");
  return s === null ? (v as number) : parseFloat(s) || 0;
}

// Lê em páginas para não esbarrar no limite padrão de 1000 linhas por consulta.
async function lerTudo<T>(
  monta: (de: number, ate: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
): Promise<T[]> {
  const out: T[] = [];
  const PAGINA = 1000;
  for (let de = 0; de < 50_000; de += PAGINA) {
    const { data, error } = await monta(de, de + PAGINA - 1);
    if (error) throw new Error(error.message);
    out.push(...(data ?? []));
    if (!data || data.length < PAGINA) break;
  }
  return out;
}

async function carregarLizy(): Promise<LizyComercial | null> {
  try {
    const [orcamentos, sync] = await Promise.all([
      lerTudo((de, ate) =>
        db.from("lizy_com_orcamentos").select("empresa, tipo_orcamento, status, vendedor, valor")
          .eq("tipo_orcamento", 1).order("empresa").order("id_externo").range(de, ate)
      ),
      db.from("lizy_com_sync").select("empresa, ultimo_sucesso").then((r) => r.data ?? []),
    ]);
    // Notas e clientes continuam sendo coletados, mas a tela atual não os exibe.
    return agregarLizy(orcamentos, [], [], sync);
  } catch (e) {
    console.error("lizy:", e);
    return null;
  }
}

// Com dados da Lizy, propostas, pedidos e distribuição por status passam a vir dela
// (só venda de produtos). Meta, importações e pendências continuam vindo das planilhas.
// Sem dados da Lizy, a tela segue com os números da planilha.
function comLizy(body: unknown, lizy: LizyComercial | null) {
  const { lizy: _antigo, ...base } = (body ?? {}) as Record<string, unknown>;
  if (!lizy || lizy.semDados) return { ...base, fonte: { origem: "planilha" } };
  return {
    ...base,
    kpis: {
      abertas: lizy.propostasAbertas,
      pedidosMatriz: lizy.pedidos.matriz,
      pedidosEletronica: lizy.pedidos.eletronica,
      pedidosFilial: lizy.pedidos.filial,
    },
    statusCounts: lizy.statusEquipe,
    fonte: { origem: "lizy", atualizadoEm: lizy.atualizadoEm, desatualizado: lizy.desatualizado },
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const ip = clientIp(req);
  if (!ipPermitido(ip)) {
    console.warn("IP bloqueado:", ip || "(vazio)");
    return json({ forbidden: true, ip: ip || null }, 200);
  }

  const lizy = await carregarLizy();

  if (!cache) cache = await loadStored();
  if (cache && Date.now() - cache.at < CACHE_MS) return json(comLizy(cache.body, lizy));

  try {
    const [propRes, fatRes] = await Promise.allSettled([
      batchGet(PROPOSTAS_ID, [
        ...UNIDADES.map((u) => `Proposta_${u}!A2:N`),
        ...UNIDADES.map((u) => `Pedido_${u}!A2:B`),
      ]),
      batchGet(FATURAMENTO_ID, ["'ANO 2026'!A2:C", "INFORMACOES!A3:C"]),
    ]);

    if (propRes.status === "rejected" && fatRes.status === "rejected") {
      throw propRes.reason;
    }
    if (propRes.status === "rejected") console.error("propostas:", propRes.reason);
    if (fatRes.status === "rejected") console.error("faturamento:", fatRes.reason);

    const propRanges = propRes.status === "fulfilled" ? propRes.value : [];
    const fatRanges = fatRes.status === "fulfilled" ? fatRes.value : [];

    const propostas = propRanges.slice(0, UNIDADES.length).flat();
    const pedidosPorUnidade = propRanges.slice(UNIDADES.length);

    const ano = fatRanges[0] ?? [];
    const info = fatRanges[1] ?? [];


    const commercialCounts: Record<string, number> = {};
    const detalheCounts: Record<string, number> = {};
    for (const r of propostas) {
      if (!r.some((c) => String(c ?? "").trim())) continue;
      const usuario = String(r[11] ?? "").toUpperCase().trim();
      if (!USUARIAS_COMERCIAIS.has(usuario)) continue;
      const s = String(r[9] ?? "").toUpperCase().trim() || "SEM STATUS";
      commercialCounts[s] = (commercialCounts[s] || 0) + 1;
      const d = String(r[13] ?? "").toUpperCase().trim() || "SEM STATUS";
      detalheCounts[d] = (detalheCounts[d] || 0) + 1;
    }
    const statusCounts = Object.entries(detalheCounts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
    const contarAbertos = (rows: string[][]) =>
      rows.filter((r) => String(r[1] ?? "").toUpperCase().trim() === "EM ABERTO").length;
    const pedidos = {
      matriz: contarAbertos(pedidosPorUnidade[0] ?? []),
      eletronica: contarAbertos(pedidosPorUnidade[1] ?? []),
      filial: contarAbertos(pedidosPorUnidade[2] ?? []),
    };


    const mesAtual = MESES[new Date(Date.now() - 3 * 3600 * 1000).getUTCMonth()];
    const row = ano.find((r) => String(r[0] ?? "").toUpperCase().trim() === mesAtual);
    const fat = row ? toNumber(row[1]) : 0;

    const importacoes: string[] = [];
    const pendencias: string[] = [];
    for (const r of info) {
      const a = String(r[0] ?? "").trim();
      const c = String(r[2] ?? "").trim();
      if (a) importacoes.push(a);
      if (c) pendencias.push(c);
    }

    const prev = (cache?.body ?? null) as Record<string, unknown> | null;
    const propOk = propRes.status === "fulfilled";
    const fatOk = fatRes.status === "fulfilled";

    const body = {
      kpis: propOk
        ? {
            abertas: commercialCounts["ABERTO"] ?? 0,
            pedidosMatriz: pedidos.matriz,
            pedidosEletronica: pedidos.eletronica,
            pedidosFilial: pedidos.filial,
          }
        : (prev?.kpis ?? { abertas: 0, pedidosMatriz: 0, pedidosEletronica: 0, pedidosFilial: 0 }),
      statusCounts: propOk ? statusCounts : (prev?.statusCounts ?? []),
      metaPctMin: fatOk ? Math.round((fat / META_MIN) * 1000) / 10 : (prev?.metaPctMin ?? 0),
      importacoes: fatOk ? importacoes : (prev?.importacoes ?? []),
      pendencias: fatOk ? pendencias : (prev?.pendencias ?? []),
      parcial: !propOk || !fatOk,
    };
    if (propOk && fatOk) { cache = { at: Date.now(), body }; await saveStored(body); }
    return json(comLizy(body, lizy));
  } catch (e) {
    console.error(e);
    const stored = cache ?? (await loadStored());
    if (stored) return json(comLizy({ ...(stored.body as Record<string, unknown>), parcial: true }, lizy));
    return json(comLizy({ kpis: { abertas: 0, pedidosMatriz: 0, pedidosEletronica: 0, pedidosFilial: 0 }, statusCounts: [], metaPctMin: 0, importacoes: [], pendencias: [], parcial: true }, lizy));
  }
});
