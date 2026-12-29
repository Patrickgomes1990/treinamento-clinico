from pathlib import Path

# Caminho do PDF de teste
diretorio = Path("data/documentos/alfa")
diretorio.mkdir(parents=True, exist_ok=True)

arquivo = diretorio / "doc-teste-001.pdf"

conteudo = """
PROTOCOLO DE PESQUISA CLINICA - DOCUMENTO FICTICIO

Identificador: DOC-TESTE-001
Empresa: Alfa Pesquisa Clinica
Versao: 1.0

1. OBJETIVO

Este documento descreve um protocolo ficticio de pesquisa clinica
para validar o processamento de documentos da plataforma.

2. CRITERIOS DE INCLUSAO

Os participantes devem atender aos criterios definidos no protocolo.
Todos os criterios devem ser avaliados pela equipe responsavel.

3. PROCEDIMENTOS

A equipe de pesquisa deve registrar as visitas, documentar os
procedimentos e manter os registros atualizados.

4. SEGURANCA

Todos os eventos adversos devem ser registrados e avaliados
conforme os procedimentos aplicaveis.

FIM DO DOCUMENTO
"""

# PDF simples com texto ASCII, usando somente Python padrão.
def escapar_pdf(texto):
    return texto.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")

linhas = [linha.strip() for linha in conteudo.strip().splitlines() if linha.strip()]

comandos = ["BT", "/F1 11 Tf", "50 790 Td", "14 TL"]

for indice, linha in enumerate(linhas):
    if indice > 0:
        comandos.append("T*")
    comandos.append(f"({escapar_pdf(linha)}) Tj")

comandos.append("ET")
stream = "\n".join(comandos).encode("ascii")

objetos = [
    b"<< /Type /Catalog /Pages 2 0 R >>",
    b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    b"<< /Length " + str(len(stream)).encode() + b" >>\nstream\n" + stream + b"\nendstream",
]

pdf = bytearray(b"%PDF-1.4\n")
offsets = [0]

for numero, objeto in enumerate(objetos, start=1):
    offsets.append(len(pdf))
    pdf.extend(f"{numero} 0 obj\n".encode())
    pdf.extend(objeto)
    pdf.extend(b"\nendobj\n")

xref = len(pdf)
pdf.extend(f"xref\n0 {len(objetos) + 1}\n".encode())
pdf.extend(b"0000000000 65535 f \n")

for offset in offsets[1:]:
    pdf.extend(f"{offset:010d} 00000 n \n".encode())

pdf.extend(
    f"trailer\n<< /Size {len(objetos) + 1} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n".encode()
)

arquivo.write_bytes(pdf)

print(f"PDF criado: {arquivo.resolve()}")
print(f"Tamanho: {arquivo.stat().st_size} bytes")
