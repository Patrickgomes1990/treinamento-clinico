
package com.treinamentoclinico.documentprocessor.event;

// Representa o evento publicado no tópico documentos.enviados.
// Cada campo corresponde a uma propriedade do JSON recebido pelo Kafka.
public record DocumentoEnviadoEvent(
        String eventId,
        String documentId,
        String tenantId,
        String fileName,
        String status
) {
}