import { carregarConfig, concluirLogin } from "@/lib/auth/fluxo";

// Sem configuração de segmento aqui de propósito: com Cache Components ligado, as rotas
// de API já são dinâmicas por padrão, e a opção "force-dynamic" causa erro de compilação.
export async function GET(request: Request) {
  const c = carregarConfig();
  if ("resposta" in c) return c.resposta;
  return concluirLogin(request, c.cfg);
}
