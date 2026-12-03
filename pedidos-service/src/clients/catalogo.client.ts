
import { ReservaEstoque } from "../types";
import { AppError } from "../errors/AppError";
import { fetchComTimeout, HttpTimeoutError } from "./http-client";

export async function reservarEstoque(
  produtoId: number,
  quantidade: number,
  correlationId: string
): Promise<ReservaEstoque> {
  const url = process.env.CATALOG_URL;

  if (!url) {
    throw new AppError(
      "CATALOG_URL não configurada",
      500,
      "CONFIGURACAO_INVALIDA"
    );
  }

  try {
    const resposta = await fetchComTimeout(
      `${url}/produtos/${produtoId}/reservas`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-correlation-id": correlationId
        },
        body: JSON.stringify({ quantidade })
      }
    );

    if ([400, 404, 409].includes(resposta.status)) {
      const dados = await resposta.json();

      throw new AppError(
        dados.mensagem ?? "Reserva recusada",
        resposta.status,
        dados.codigo ?? "ERRO_RESERVA"
      );
    }

    if (!resposta.ok) {
      throw new AppError(
        "Catálogo indisponível",
        502,
        "CATALOGO_INDISPONIVEL"
      );
    }

    const dados = await resposta.json();

    if (
      dados.produtoId !== produtoId ||
      dados.reservado !== quantidade ||
      !Number.isFinite(dados.precoUnitario)
    ) {
      throw new AppError(
        "Resposta inválida do Catálogo",
        502,
        "RESPOSTA_INVALIDA"
      );
    }

    return dados as ReservaEstoque;
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    if (error instanceof HttpTimeoutError) {
      throw new AppError(
        "Catálogo demorou para responder",
        504,
        "CATALOGO_TIMEOUT"
      );
    }

    throw new AppError(
      "Catálogo indisponível",
      502,
      "CATALOGO_INDISPONIVEL"
    );
  }
}
