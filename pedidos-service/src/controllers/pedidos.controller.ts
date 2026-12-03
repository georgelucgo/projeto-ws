import type { Request, Response, NextFunction } from "express";
import * as pedidoService from "../services/pedidos.service";

export async function criar(req: Request, res: Response, next: NextFunction) {
  try {
    const pedido = await pedidoService.criarPedido(
      req.body,
      String(res.locals.correlationId),
    );
    res.status(201).json(pedido);
  } catch (error) {
    next(error);
  }
}

export async function listar(req: Request, res: Response, next: NextFunction) {
  try {
    const pedidos = await pedidoService.listarPedidos();
    res.status(200).json(pedidos);
  } catch (error) {
    next(error);
  }
}

export async function buscarPorId(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const pedido = await pedidoService.buscarPedidoPorId(Number(req.params.id));
    res.status(200).json(pedido);
  } catch (error) {
    next(error);
  }
}
