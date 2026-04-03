import type { FastifyInstance, FastifyReply } from "fastify";
import {
	createPromo,
	getPromoList,
	activatePromo,
} from "../services/promo.service";
import {
	CreatePromoSchema,
	ActivatePromoSchema,
} from "../schemas/promo.schema";
import { DomainError } from "../core/errors";
import { Result, ResultAsync } from "neverthrow";
import { ZodTypeProvider } from "fastify-type-provider-zod";

const handleResult = async <T>(
	reply: FastifyReply,
	result:
		| Result<T, DomainError>
		| Promise<Result<T, DomainError>>
		| ResultAsync<T, DomainError>,
) => {
	const data = await result;
	if (data.isOk()) {
		return reply.send(data.value);
	}

	const error = data.error as DomainError;
	const statusMap: Record<string, number> = {
		NOT_FOUND: 404,
		CONFLICT: 409,
		EXPIRED: 410,
		LIMIT_EXCEEDED: 400,
		VALIDATION: 400,
		INTERNAL: 500,
	};

	return reply.status(statusMap[error.type] || 500).send({
		error: error.type,
		message: error.message,
		detail: error.detail,
	});
};

export const promoRoutes = async (fastify: FastifyInstance) => {
	const server = fastify.withTypeProvider<ZodTypeProvider>();

	server.post(
		"/promos",
		{
			schema: { body: CreatePromoSchema },
		},
		async (request, reply) => {
			const result = createPromo(request.body);
			return handleResult(reply, result);
		},
	);

	server.get("/promos", async (_request, reply) => {
		const result = getPromoList();
		return handleResult(reply, result);
	});

	server.post(
		"/promos/activate",
		{
			schema: { body: ActivatePromoSchema },
		},
		async (request, reply) => {
			const result = activatePromo(request.body);
			return handleResult(reply, result);
		},
	);
};
