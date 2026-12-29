package com.treinamentoclinico.documentprocessor.consumer;

import com.treinamentoclinico.documentprocessor.event.DocumentoEnviadoEvent;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

@Component
public class DocumentoEnviadoConsumer {

    private final ObjectMapper objectMapper;

    public DocumentoEnviadoConsumer(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    @KafkaListener(
        topics = "documentos.enviados",
        groupId = "document-processor-group"
    )
    public void consumir(String mensagem) {

        DocumentoEnviadoEvent evento = objectMapper.readValue(
            mensagem,
            DocumentoEnviadoEvent.class
        );

        System.out.println("Evento recebido do Kafka");
        System.out.println("Event ID: " + evento.eventId());
        System.out.println("Document ID: " + evento.documentId());
        System.out.println("Tenant ID: " + evento.tenantId());
        System.out.println("Arquivo: " + evento.fileName());
        System.out.println("Status: " + evento.status());
    }
}