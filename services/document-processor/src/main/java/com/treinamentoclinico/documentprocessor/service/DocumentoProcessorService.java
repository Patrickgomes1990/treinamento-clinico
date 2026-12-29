
package com.treinamentoclinico.documentprocessor.service;

import com.treinamentoclinico.documentprocessor.event.DocumentoEnviadoEvent;
import org.springframework.stereotype.Service;

@Service
public class DocumentoProcessorService {

    public void processar(DocumentoEnviadoEvent evento) {

        System.out.println("======================================");
        System.out.println("INICIANDO PROCESSAMENTO DO DOCUMENTO");

        System.out.println("Documento: " + evento.fileName());
        System.out.println("Document ID: " + evento.documentId());
        System.out.println("Tenant ID: " + evento.tenantId());

        // Simula a leitura do conteúdo do documento.
        String conteudo = """
            Este é um documento de pesquisa clínica.
            O protocolo descreve os objetivos do estudo,
            os critérios de inclusão e exclusão dos participantes
            e os procedimentos de segurança.
            """;

        // Divide o conteúdo em fragmentos para futura indexação RAG.
        String[] chunks = conteudo.split("\\n");

        System.out.println("Quantidade de chunks: " + chunks.length);

        for (int i = 0; i < chunks.length; i++) {
            if (!chunks[i].isBlank()) {
                System.out.println("Chunk " + (i + 1) + ": " + chunks[i]);
            }
        }

        System.out.println("PROCESSAMENTO CONCLUÍDO");
        System.out.println("======================================");
    }
}
