// CSV para Excel em português: separador ";", BOM UTF-8 e proteção contra
// "injeção de fórmula" (células que começam com = + - @ viram texto).
function celula(v: string | number): string {
  if (typeof v === "number") return String(v);
  let s = v;
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  if (/[;"\n\r]/.test(s)) s = `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function gerarCsv(linhas: (string | number)[][]): string {
  return "\uFEFF" + linhas.map((l) => l.map(celula).join(";")).join("\r\n") + "\r\n";
}
