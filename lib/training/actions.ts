"use server";

import { requireRole } from "@/lib/auth/session";
import { paraPublico } from "./content";
import { moduloLiberado, perguntarAoMaterialDoAluno, submeterProva, type ResultadoProva } from "./service";
import type { ModuloPublico } from "./types";

// Server Actions são endpoints públicos: toda ação confere o perfil e a
// permissão de novo, mesmo que a tela já esconda o botão.

export async function abrirModulo(moduloId: string): Promise<ModuloPublico | null> {
  const user = await requireRole("aluno");
  const modulo = moduloLiberado(user, String(moduloId));
  return modulo ? paraPublico(modulo) : null;
}

export async function enviarProva(moduloId: string, respostas: number[]): Promise<ResultadoProva> {
  const user = await requireRole("aluno");
  return submeterProva(user, String(moduloId), respostas);
}

export async function perguntarAoMaterial(texto: string): Promise<{ resposta: string }> {
  const user = await requireRole("aluno");
  const r = perguntarAoMaterialDoAluno(user, String(texto ?? ""));
  return { resposta: r.resposta };
}
