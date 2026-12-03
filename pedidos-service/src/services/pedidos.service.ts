
import { CriarPedidoInput } from "../types";
import { reservarEstoque } from "../clients/catalogo.client";
import { pedidosRepository } from "../repositories/pedidos.repository";
import { AppError } from "../errors/AppError";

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

export async function criarPedido(input: CriarPedidoInput) {
  const { produtoId, quantidade, clienteEmail } = input ?? {};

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

  // Reserva no Catálogo primeiro
  const reserva = await reservarEstoque(produtoId, quantidade);

  const precoUnitario = reserva.precoUnitario;
  const total = Number(
    (precoUnitario * quantidade).toFixed(2)
  );

  // Agora salva no PostgreSQL
  const pedido = await pedidosRepository.criar({
    produtoId,
    quantidade,
    clienteEmail,
    precoUnitario,
    total
  });

  return formatarPedido(pedido);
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
