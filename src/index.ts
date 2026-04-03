import Fastify from "fastify";
import {
	serializerCompiler,
	validatorCompiler,
	ZodTypeProvider,
} from "fastify-type-provider-zod";
import { promoRoutes } from "./routes/promo.routes";

export const server = Fastify({
	logger: true,
}).withTypeProvider<ZodTypeProvider>();

server.setValidatorCompiler(validatorCompiler);
server.setSerializerCompiler(serializerCompiler);

server.register(promoRoutes);

const start = async () => {
	try {
		await server.listen({ port: 3000, host: "0.0.0.0" });
		console.log("🚀 Server ready at http://localhost:3000");
	} catch (err) {
		server.log.error(err);
		process.exit(1);
	}
};

start();
