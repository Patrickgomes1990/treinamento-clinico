package com.treinamentoclinico.documentprocessor.service;

import com.treinamentoclinico.documentprocessor.event.DocumentoEnviadoEvent;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.File;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;

@Service
public class DocumentoProcessorService {

    private final Path diretorioDocumentos;

    public DocumentoProcessorService(
            @Value("${app.documentos.diretorio}") String diretorioDocumentos) {
        this.diretorioDocumentos =
                Path.of(diretorioDocumentos).toAbsolutePath().normalize();
    }

    public void processar(DocumentoEnviadoEvent evento) {

        System.out.println("======================================");
        System.out.println("INICIANDO PROCESSAMENTO DO DOCUMENTO");
        System.out.println("Documento: " + evento.fileName());
        System.out.println("Document ID: " + evento.documentId());
        System.out.println("Tenant ID: " + evento.tenantId());

        try {
            validarIdentificador(evento.tenantId(), "tenantId");
            validarIdentificador(evento.documentId(), "documentId");

            Path arquivo = diretorioDocumentos
                    .resolve(evento.tenantId())
                    .resolve(evento.documentId() + ".pdf")
                    .normalize();

            if (!arquivo.startsWith(diretorioDocumentos)) {
                throw new SecurityException("Caminho de documento inválido.");
            }

            if (!Files.isRegularFile(arquivo)) {
                throw new IllegalArgumentException(
                        "Arquivo PDF não encontrado: " + arquivo);
            }

            String conteudo = extrairTexto(arquivo);

            if (conteudo.isBlank()) {
                throw new IllegalArgumentException(
                        "O PDF não contém texto extraível.");
            }

            List<String> chunks = dividirEmChunks(conteudo);

            System.out.println("Quantidade de chunks: " + chunks.size());

            for (int i = 0; i < chunks.size(); i++) {
                System.out.println(
                        "Chunk " + (i + 1) + ": "
                        + chunks.get(i).length() + " caracteres");
            }

            System.out.println("PROCESSAMENTO CONCLUÍDO");

        } catch (Exception e) {
            System.err.println(
                    "ERRO NO PROCESSAMENTO: " + e.getMessage());
            throw new RuntimeException(
                    "Falha ao processar documento " + evento.documentId(), e);
        } finally {
            System.out.println("======================================");
        }
    }

    private void validarIdentificador(String valor, String campo) {
        if (valor == null || !valor.matches("[a-zA-Z0-9_-]{1,100}")) {
            throw new SecurityException(
                    "Identificador inválido: " + campo);
        }
    }

    private String extrairTexto(Path arquivo) throws Exception {
        try (PDDocument documento = Loader.loadPDF(arquivo.toFile())) {
            PDFTextStripper stripper = new PDFTextStripper();
            return stripper.getText(documento).trim();
        }
    }

    private List<String> dividirEmChunks(String texto) {
        final int tamanhoMaximo = 1000;
        final int sobreposicao = 150;

        List<String> chunks = new ArrayList<>();
        String textoLimpo = texto.replaceAll("\\s+", " ").trim();

        int inicio = 0;

        while (inicio < textoLimpo.length()) {
            int fim = Math.min(inicio + tamanhoMaximo,
                    textoLimpo.length());

            if (fim < textoLimpo.length()) {
                int limite = textoLimpo.lastIndexOf(' ', fim);
                if (limite > inicio) {
                    fim = limite;
                }
            }

            String chunk = textoLimpo.substring(inicio, fim).trim();

            if (!chunk.isEmpty()) {
                chunks.add(chunk);
            }

            if (fim >= textoLimpo.length()) {
                break;
            }

            inicio = Math.max(inicio + 1, fim - sobreposicao);
        }

        return chunks;
    }
}
