
import express from "express";
import "dotenv/config";
import { randomUUID } from "node:crypto";
import { notificacoesRepository } from "./repositories/notificacoes.repository";

const app = express();
const PORT = Number(process.env.PORT) || 3002;

app.use(express.json());

// Identificação e logs das requisições
app.use((req, res, next) => {
  const correlationId =
    req.header("x-correlation-id")?.trim() || randomUUID();

  res.locals.correlationId = correlationId;
  res.setHeader("x-correlation-id", correlationId);

  res.on("finish", () => {
    console.log(JSON.stringify({
      service: "notificacoes",
      correlationId,
      action: `${req.method} ${req.path}`,
      status: res.statusCode
    }));
  });

  next();
});

app.get("/health", (req, res) => {
  res.status(200).json({
    mensagem: "Serviço de Notificações funcionando"
  });
});

// Registrar notificação
app.post("/notificacoes", async (req, res, next) => {
  try {
    const { pedidoId, destino, mensagem } = req.body ?? {};

    if (
      !Number.isInteger(pedidoId) ||
      pedidoId <= 0 ||
      typeof destino !== "string" ||
      destino.trim() === "" ||
      typeof mensagem !== "string" ||
      mensagem.trim() === ""
    ) {
      res.status(400).json({
        mensagem: "Dados da notificação são inválidos",
        codigo: "DADOS_INVALIDOS"
      });
      return;
    }

    const notificacao = await notificacoesRepository.criar({
      pedidoId,
      destino: destino.trim(),
      mensagem: mensagem.trim()
    });

    res.status(201).json(notificacao);
  } catch (error) {
    next(error);
  }
});

// Listar notificações
app.get("/notificacoes", async (req, res, next) => {
  try {
    const notificacoes = await notificacoesRepository.listar();
    res.status(200).json(notificacoes);
  } catch (error) {
    next(error);
  }
});

// Buscar por ID
app.get("/notificacoes/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({
        mensagem: "ID inválido",
        codigo: "ID_INVALIDO"
      });
      return;
    }

    const notificacao =
      await notificacoesRepository.buscarPorId(id);

    if (!notificacao) {
      res.status(404).json({
        mensagem: "Notificação não encontrada",
        codigo: "NOTIFICACAO_NAO_ENCONTRADA"
      });
      return;
    }

    res.status(200).json(notificacao);
  } catch (error) {
    next(error);
  }
});

// Erros inesperados
app.use((
  error: unknown,
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) => {
  console.error("Erro no serviço de Notificações:", error);

  res.status(500).json({
    mensagem: "Erro interno do servidor",
    codigo: "ERRO_INTERNO"
  });
});

app.listen(PORT, () => {
  console.log(`Notificações rodando na porta ${PORT}`);
});
