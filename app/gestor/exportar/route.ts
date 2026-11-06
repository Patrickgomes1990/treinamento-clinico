import { requireRole } from "@/lib/auth/session";
import { companyName } from "@/lib/data";
import { carregarModulos } from "@/lib/training/content";
import { gerarCsv } from "@/lib/training/csv";
import { formatarData, relatorioDeAlunos } from "@/lib/training/relatorio";

export async function GET() {
  const user = await requireRole("gestor");
  const modulos = carregarModulos();
  const linhas = relatorioDeAlunos(user);

  const cabecalho = [
    "Nome",
    "E-mail",
    "Situação",
    "Módulos aprovados",
    "Total de módulos",
    "Última atividade",
    ...modulos.map((m) => `Módulo ${m.ordem} - melhor nota (%)`),
  ];
  const dados = linhas.map((l) => [
    l.aluno.name,
    l.aluno.email,
    l.situacao,
    l.aprovados,
    l.total,
    formatarData(l.ultimaAtividade),
    ...l.itens.map((i) => i.melhorNota ?? ""),
  ]);

  const empresa = companyName(user.companyId)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const dia = new Date().toISOString().slice(0, 10);

  return new Response(gerarCsv([cabecalho, ...dados]), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="progresso-${empresa}-${dia}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
