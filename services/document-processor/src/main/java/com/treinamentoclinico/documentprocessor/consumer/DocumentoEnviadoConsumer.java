
package com.treinamentoclinico.documentprocessor.consumer;

import com.treinamentoclinico.documentprocessor.event.DocumentoEnviadoEvent;
import com.treinamentoclinico.documentprocessor.service.DocumentoProcessorService;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

@Component
public class DocumentoEnviadoConsumer {

    private final ObjectMapper objectMapper;
    private final DocumentoProcessorService documentoProcessorService;

    public DocumentoEnviadoConsumer(
            ObjectMapper objectMapper,
            DocumentoProcessorService documentoProcessorService) {
        this.objectMapper = objectMapper;
        this.documentoProcessorService = documentoProcessorService;
    }

    @KafkaListener(
        topics = "documentos.enviados",
        groupId = "document-processor-group"
    )
    public void consumir(String mensagem) {
        try {
            DocumentoEnviadoEvent evento =
                objectMapper.readValue(mensagem, DocumentoEnviadoEvent.class);

            System.out.println("EVENTO RECEBIDO: " + evento.eventId());

            documentoProcessorService.processar(evento);

        } catch (Exception e) {
            System.err.println("Erro ao processar evento Kafka: " + e.getMessage());
            throw new RuntimeException("Falha ao consumir evento", e);
        }
    }
}
