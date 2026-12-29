import { Kafka, type Producer } from "kafkajs";

export interface DocumentoEnviadoEvent {
  eventId: string;
  documentId: string;
  tenantId: string;
  fileName: string;
  status: "ENVIADO";
}

type KafkaGlobal = typeof globalThis & {
  __treinamentoKafkaProducer?: Producer;
  __treinamentoKafkaConnect?: Promise<Producer>;
};

const estado = globalThis as KafkaGlobal;

function obterProducer(): Producer {
  if (estado.__treinamentoKafkaProducer) {
    return estado.__treinamentoKafkaProducer;
  }

  const brokers = (
    process.env.KAFKA_BROKERS ?? "localhost:9092"
  )
    .split(",")
    .map((broker) => broker.trim())
    .filter(Boolean);

  if (brokers.length === 0) {
    throw new Error("Nenhum broker Kafka foi configurado.");
  }

  const kafka = new Kafka({
    clientId: "treinamento-clinico",
    brokers,
  });

  const producer = kafka.producer();

  estado.__treinamentoKafkaProducer = producer;

  return producer;
}

export async function publicarDocumento(
  evento: DocumentoEnviadoEvent
): Promise<void> {
  const producer = obterProducer();

  if (!estado.__treinamentoKafkaConnect) {
    estado.__treinamentoKafkaConnect = producer
      .connect()
      .then(() => producer)
      .catch((erro) => {
        delete estado.__treinamentoKafkaProducer;
        delete estado.__treinamentoKafkaConnect;
        throw erro;
      });
  }

  await estado.__treinamentoKafkaConnect;

  await producer.send({
    topic:
      process.env.KAFKA_TOPIC_DOCUMENTOS_ENVIADOS ??
      "documentos.enviados",
    messages: [
      {
        key: evento.documentId,
        value: JSON.stringify(evento),
      },
    ],
  });
}
