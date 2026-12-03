
import { CriarPedidoInput } from "../types";
import { reservarEstoque } from "../clients/catalogo.client";
import { pedidosRepository } from "../repositories/pedidos.repository";
import { AppError } from "../errors/AppError";
import { enviarNotificacao } from "../clients/notificacoes.client";

// Converte dados do Prisma para o formato da API
function formatarPedido(pedido: any) {
  return {
    id: pedido.id,
    produtoId: pedido.produtoId,
    quantidade: pedido.quantidade,
    clienteEmail: pedido.clienteEmail,
    precoUnitario: Number(pedido.precoUnitario),
    total: Number(pedido.total),
    status: "confirmado",
    notificacaoStatus: pedido.notificacaoStatus,
    criadoEm: pedido.criadoEm
  };
}


export async function criarPedido(
  input: CriarPedidoInput,
  correlationId: string
) {
  const { produtoId, quantidade, clienteEmail } = input ?? {};

  // 1. Validar
  if (
    !Number.isInteger(produtoId) ||
    produtoId <= 0 ||
    !Number.isInteger(quantidade) ||
    quantidade <= 0 ||
    typeof clienteEmail !== "string" ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clienteEmail)
  ) {
    throw new AppError(
      "Dados do pedido são inválidos",
      400,
      "DADOS_INVALIDOS"
    );
  }

  // 2. Reservar estoque
  const reserva = await reservarEstoque(
    produtoId,
    quantidade,
    correlationId
  );

  console.log(JSON.stringify({
    service: "pedidos",
    correlationId,
    action: "reservar_estoque",
    status: "sucesso"
  }));

  // 3. Calcular total e persistir pedido
  const precoUnitario = reserva.precoUnitario;
  const total = Number(
    (precoUnitario * quantidade).toFixed(2)
  );

  const pedido = await pedidosRepository.criar({
    produtoId,
    quantidade,
    clienteEmail,
    precoUnitario,
    total
  });

  let notificacaoStatus = "enviada";

  try {
    const resposta = await enviarNotificacao(
      pedido.id,
      clienteEmail,
      correlationId
    );

    if (!resposta.ok) {
      notificacaoStatus = "pendente";
    }
  } catch {
    notificacaoStatus = "pendente";
  }

  console.log(JSON.stringify({
    service: "pedidos",
    correlationId,
    action: "enviar_notificacao",
    pedidoId: pedido.id,
    status: notificacaoStatus
  }));

  const atualizado =
    await pedidosRepository.atualizarNotificacaoStatus(
      pedido.id,
      notificacaoStatus
    );

  return formatarPedido(atualizado);
}


export async function listarPedidos() {
  const pedidos = await pedidosRepository.listar();
  return pedidos.map(formatarPedido);
}

export async function buscarPedidoPorId(id: number) {
  const pedido = await pedidosRepository.buscarPorId(id);

  if (!pedido) {
    throw new AppError(
      "Pedido não encontrado",
      404,
      "PEDIDO_NAO_ENCONTRADO"
    );
  }

  return formatarPedido(pedido);
}
