
import express, { Request, Response, NextFunction } from "express";
import dotenv from "dotenv";
import { randomUUID } from "node:crypto";
import pedidosRoutes from "./routes/pedidos.routes";
import { AppError } from "./errors/AppError";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json());


app.use((req, res, next) => {
  const correlationId =
    req.header("x-correlation-id")?.trim() || randomUUID();

  res.locals.correlationId = correlationId;
  res.setHeader("x-correlation-id", correlationId);

  res.on("finish", () => {
    console.log(JSON.stringify({
      service: "pedidos",
      correlationId,
      action: `${req.method} ${req.path}`,
      status: res.statusCode
    }));
  });

  next();
});

app.get("/health", (req, res) => {
  res.status(200).json({
    mensagem: "Serviço de Pedidos funcionando"
  });
});


app.use(pedidosRoutes);

app.use((
  error: unknown,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (error instanceof AppError) {
    res.status(error.status).json({
      mensagem: error.message,
      codigo: error.codigo
    });
    return;
  }

  console.error("Erro inesperado:", error);

  res.status(500).json({
    mensagem: "Erro interno do servidor",
    codigo: "ERRO_INTERNO"
  });
});

app.listen(PORT, () => {
  console.log(`Pedidos rodando na porta ${PORT}`);
});
