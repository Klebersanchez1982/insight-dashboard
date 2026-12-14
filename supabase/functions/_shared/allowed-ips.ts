// IPs da rede da empresa autorizados a ler o dashboard e a enviar dados da Lizy.
// Lista única para que leitura (dashboard-data) e envio (lizy-ingest-comercial) sigam a mesma regra.
export const ALLOWED_IPS = ["45.230.209.12", "170.83.211.253", "207.175.66.13"];

const CF_WORKER_IP = "2a06:98c0:3600::103";

export function clientIp(req: Request): string {
  const cf = req.headers.get("cf-connecting-ip")?.trim() ?? "";
  if (cf === CF_WORKER_IP) {
    const sb = req.headers.get("sb-forwarded-for")?.split(",")[0]?.trim();
    if (sb) return sb;
  }
  if (cf) return cf;
  const xff = req.headers.get("x-forwarded-for");
  return xff ? xff.split(",")[0].trim() : "";
}

export const ipPermitido = (ip: string) => ALLOWED_IPS.includes(ip);
