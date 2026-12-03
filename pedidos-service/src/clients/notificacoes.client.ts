
import { fetchComTimeout } from "./http-client";

export async function enviarNotificacao(
  pedidoId: number,
  destino: string,
  correlationId: string
): Promise<Response> {
  const url = process.env.NOTIFICATION_URL;

  if (!url) {
    throw new Error("NOTIFICATION_URL não configurada");
  }

  return fetchComTimeout(`${url}/notificacoes`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-correlation-id": correlationId
    },
    body: JSON.stringify({
      pedidoId,
      destino,
      mensagem: `Pedido ${pedidoId} confirmado`
    })
  });
}
