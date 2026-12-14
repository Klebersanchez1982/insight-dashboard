import { supabase } from "@/integrations/supabase/client";

export interface DashboardData {
  kpis: {
    abertas: number;
    pedidosMatriz: number;
    pedidosEletronica: number;
    pedidosFilial: number;
  };

  statusCounts: { name: string; value: number }[];
  metaPctMin: number;
  importacoes: string[];
  pendencias: string[];
  /** De onde vieram propostas, pedidos e status: Lizy (venda de produtos) ou planilha. */
  fonte?: { origem: "lizy" | "planilha"; atualizadoEm?: string | null; desatualizado?: boolean };
}

export class AccessDeniedError extends Error {
  ip?: string | null;
  constructor(message = "forbidden", ip?: string | null) {
    super(message);
    this.ip = ip;
  }
}

export async function fetchDashboard(): Promise<DashboardData> {
  const { data, error } = await supabase.functions.invoke("dashboard-data");
  if (error) {
    const status = (error as { context?: Response }).context?.status;
    if (status === 403) throw new AccessDeniedError("forbidden");
    throw error;
  }
  if (data && (data as { forbidden?: boolean }).forbidden) {
    throw new AccessDeniedError("forbidden", (data as { ip?: string | null }).ip ?? null);
  }
  return data as DashboardData;
}
