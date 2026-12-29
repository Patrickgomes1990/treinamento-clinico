package com.treinamentoclinico.documentprocessor.config;

import org.apache.kafka.clients.admin.NewTopic;
import org.apache.kafka.clients.producer.ProducerConfig;
import org.apache.kafka.common.serialization.StringSerializer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.core.DefaultKafkaProducerFactory;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.kafka.core.ProducerFactory;
import org.springframework.kafka.config.TopicBuilder;
import org.springframework.kafka.listener.DefaultErrorHandler;
import org.springframework.kafka.listener.DeadLetterPublishingRecoverer;
import org.springframework.util.backoff.FixedBackOff;

import java.util.HashMap;
import java.util.Map;

@Configuration
public class KafkaErrorConfig {

    private static final String TOPICO_DLT = "documentos.enviados.DLT";

    // Cria a DLT com três partições, correspondentes ao tópico original.
    @Bean
    public NewTopic documentosEnviadosDlt() {
        return TopicBuilder.name(TOPICO_DLT)
                .partitions(3)
                .replicas(1)
                .build();
    }

    // Configura um produtor exclusivo para a DLT.
    // A chave e o valor são publicados como texto, sem conversão JSON.
    @Bean
    public ProducerFactory<String, String> dltProducerFactory() {

        Map<String, Object> propriedades = new HashMap<>();

        propriedades.put(
                ProducerConfig.BOOTSTRAP_SERVERS_CONFIG,
                "localhost:9092"
        );

        propriedades.put(
                ProducerConfig.KEY_SERIALIZER_CLASS_CONFIG,
                StringSerializer.class
        );

        propriedades.put(
                ProducerConfig.VALUE_SERIALIZER_CLASS_CONFIG,
                StringSerializer.class
        );

        return new DefaultKafkaProducerFactory<>(propriedades);
    }

    // Disponibiliza o KafkaTemplate que será usado exclusivamente pela DLT.
    @Bean
    public KafkaTemplate<String, String> dltKafkaTemplate() {
        return new KafkaTemplate<>(dltProducerFactory());
    }

    // Encaminha a mensagem original para a mesma partição na DLT.
    @Bean
    public DeadLetterPublishingRecoverer recoverer(
            KafkaTemplate<String, String> dltKafkaTemplate) {

        return new DeadLetterPublishingRecoverer(
                dltKafkaTemplate,
                (record, exception) ->
                        new org.apache.kafka.common.TopicPartition(
                                TOPICO_DLT,
                                record.partition()
                        )
        );
    }

    // Executa duas tentativas adicionais antes de encaminhar para a DLT.
    @Bean
    public DefaultErrorHandler errorHandler(
            DeadLetterPublishingRecoverer recoverer) {

        FixedBackOff backOff = new FixedBackOff(1000L, 2L);

        return new DefaultErrorHandler(recoverer, backOff);
    }
}
