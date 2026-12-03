import { prisma } from "../lib/prisma";

type NovoPedido = {
  produtoId: number;
  quantidade: number;
  clienteEmail: string;
  precoUnitario: number;
  total: number;
};

export const pedidosRepository = {
  listar() {
    return prisma.pedido.findMany({
      orderBy: { id: "asc" },
    });
  },

  buscarPorId(id: number) {
    return prisma.pedido.findUnique({
      where: { id },
    });
  },

  criar(dados: NovoPedido) {
    return prisma.pedido.create({
      data: {
        ...dados,
        status: "CONFIRMADO",
      },
    });
  },

  atualizarNotificacaoStatus(id: number, notificacaoStatus: string) {
    return prisma.pedido.update({
      where: { id },
      data: { notificacaoStatus },
    });
  },
};
