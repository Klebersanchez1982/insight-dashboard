import { FileText, ShoppingCart, RefreshCw, Package, Info, ShieldX, AlertTriangle } from "lucide-react";
import logo from "@/assets/logo.png";
import { KpiCard } from "@/components/KpiCard";
import { MetaRangeCard } from "@/components/MetaRangeCard";
import { InfoListCard } from "@/components/InfoListCard";
import { StatusChart } from "@/components/StatusChart";
import { fetchDashboard, AccessDeniedError, type DashboardData } from "@/data/cncshopData";
import { useQuery } from "@tanstack/react-query";
import { ClockWeather } from "@/components/ClockWeather";

const CncShop = () => {
  const { data, isLoading, error, refetch, dataUpdatedAt } = useQuery<DashboardData>({
    queryKey: ["cncshop-dashboard"],
    queryFn: fetchDashboard,
    refetchInterval: 60 * 60 * 1000, // dados do painel: a cada 60 min
    retry: (count, err) => !(err instanceof AccessDeniedError) && count < 2,
  });

  if (error instanceof AccessDeniedError) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="w-full max-w-sm bg-card border border-border rounded-lg p-8 text-center space-y-4">
          <ShieldX className="h-10 w-10 text-destructive mx-auto" />
          <h1 className="text-xl font-bold text-foreground">Acesso não autorizado</h1>
          <p className="text-sm text-muted-foreground">Este dashboard só pode ser acessado a partir da rede autorizada.</p>
          {error.ip && (
            <p className="text-xs font-mono text-muted-foreground bg-muted/60 rounded px-3 py-1.5">
              IP detectado: {error.ip}
            </p>
          )}
        </div>
      </div>
    );
  }

  const propostasAbertas = data?.kpis.abertas ?? 0;
  const pedidosMatriz = data?.kpis.pedidosMatriz ?? 0;
  const pedidosEletronica = data?.kpis.pedidosEletronica ?? 0;
  const pedidosFilial = data?.kpis.pedidosFilial ?? 0;

  const statusData = data?.statusCounts ?? [];
  const infos = { importacoes: data?.importacoes ?? [], informacoes: data?.pendencias ?? [] };
  const metaAtual = { faturamento: ((data?.metaPctMin ?? 0) / 100) * 400000 };

  const daLizy = data?.fonte?.origem === "lizy";
  const subPedidos = daLizy ? "Aprovados · venda de produtos" : "Status: Em Aberto";
  const lizyHora = data?.fonte?.atualizadoEm
    ? new Date(data.fonte.atualizadoEm).toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" })
    : null;

  const lastUpdate = dataUpdatedAt
    ? new Date(dataUpdatedAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
    : "—";

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-[1920px] mx-auto px-6 xl:px-10 py-4 flex items-center gap-3">
          <div className="bg-white rounded-md px-3 py-1">
            <img src={logo} alt="CNCShop - Grupo Manutex CNC" className="h-10" />
          </div>
          <div>
            <h1 className="font-bold text-foreground tracking-tight text-3xl">CNCSHOP</h1>
            <p className="text-muted-foreground text-base">
              Dashboard Comercial — Propostas e Pedidos
              {daLizy && lizyHora && <span className="ml-2 text-sm">· Lizy {lizyHora}</span>}
            </p>
          </div>
          <div className="ml-auto">
            <ClockWeather />
          </div>
        </div>
      </header>

      <main className="max-w-[1920px] mx-auto px-6 xl:px-10 py-8 space-y-8">
        {isLoading ? (
          <div className="flex items-center justify-center py-20 text-muted-foreground">
            <RefreshCw className="h-6 w-6 animate-spin mr-3" />
            Carregando dados…
          </div>
        ) : (
          <>
            {error && (
              <div className="rounded-md border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                Não foi possível carregar os dados agora. Nova tentativa automática em instantes.
              </div>
            )}
            {daLizy && data?.fonte?.desatualizado && (
              <div className="flex items-center gap-2 rounded-md border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                <AlertTriangle className="h-4 w-4" />
                Dados da Lizy desatualizados{lizyHora ? ` (última coleta ${lizyHora})` : ""} — verificar o coletor no PC da TV.
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
              <KpiCard title="Propostas Comerciais em Aberto" value={propostasAbertas} icon={<FileText className="h-6 w-6" />} subtitle={daLizy ? "Todas as unidades · produtos · todos os status" : "Todas as unidades"} />
              <KpiCard title="Pedidos de Venda — Matriz" value={pedidosMatriz} icon={<ShoppingCart className="h-6 w-6" />} subtitle={subPedidos} />
              <KpiCard title="Pedidos de Venda — Eletrônica" value={pedidosEletronica} icon={<ShoppingCart className="h-6 w-6" />} subtitle={subPedidos} />
              <KpiCard title="Pedidos de Venda — Filial" value={pedidosFilial} icon={<ShoppingCart className="h-6 w-6" />} subtitle={subPedidos} />
            </div>


            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
              <div className="flex flex-col gap-6">
                <MetaRangeCard
                  atual={metaAtual?.faturamento ?? 0}
                  metaMin={400000}
                  metaMax={800000}
                />
                <div className="flex-1 min-h-[280px]">
                  <StatusChart data={statusData} title="Distribuição por Status — Equipe Comercial" layout="vertical" />
                </div>
              </div>
              <InfoListCard
                title="Importações"
                items={infos?.importacoes ?? []}
                icon={<Package className="h-6 w-6" />}
              />
              <InfoListCard
                title="​pendências "
                items={infos?.informacoes ?? []}
                icon={<Info className="h-6 w-6" />}
              />
            </div>

          </>
        )}
      </main>
    </div>
  );
};

export default CncShop;
