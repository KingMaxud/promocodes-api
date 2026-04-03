import { describe, it, expect, beforeEach, beforeAll, afterAll } from "vitest";
import { prisma } from "../infrastructure/prisma";
import { server } from "../index";
import request from 'supertest';

describe("Promo Code API Integration", () => {
	beforeEach(async () => {
		await prisma.activation.deleteMany();
		await prisma.promoCode.deleteMany();
	});
	afterAll(async () => {
		await server.close();
		await prisma.$disconnect();
	});

	// 1. УСПЕХ: Создание и активация
	it("should create and activate promo code successfully", async () => {
		const promoData = {
			code: "WELCOME2025",
			discount: 20,
			limit: 10,
			expiresAt: new Date(Date.now() + 86400000).toISOString(),
		};

		await request(server.server).post("/promos").send(promoData);

		const res = await request(server.server)
			.post("/promos/activate")
			.send({ code: "WELCOME2025", email: "test@example.com" });

		expect(res.status).toBe(200);
		expect(res.body.email).toBe("test@example.com");
	});

	// 2. ПРОСРОЧКА: 410 Gone
	it("should return 410 when promo code is expired", async () => {
		await prisma.promoCode.create({
			data: {
				code: "EXPIRED",
				discount: 10,
				limit: 5,
				expiresAt: new Date(Date.now() - 1000),
			},
		});

		const res = await request(server.server)
			.post("/promos/activate")
			.send({ code: "EXPIRED", email: "test@example.com" });

		expect(res.status).toBe(410);
		expect(res.body.error).toBe("EXPIRED");
	});

	// 3. ЛИМИТ: 400 Limit Exceeded
	it("should return 400 when usage limit is reached", async () => {
		await prisma.promoCode.create({
			data: {
				code: "LIMIT_1",
				discount: 10,
				limit: 1,
				expiresAt: new Date(Date.now() + 86400000),
				usedCount: 1,
			},
		});

		const res = await request(server.server)
			.post("/promos/activate")
			.send({ code: "LIMIT_1", email: "new@example.com" });

		expect(res.status).toBe(400);
		expect(res.body.error).toBe("LIMIT_EXCEEDED");
	});

	// 4. ДУБЛИКАТ EMAIL: 409 Conflict
	it("should return 409 when email activates same code twice", async () => {
		const code = "SINGLE_USE";
		const email = "user@test.com";

		const promo = await prisma.promoCode.create({
			data: {
				code,
				discount: 10,
				limit: 10,
				expiresAt: new Date(Date.now() + 86400000),
			},
		});

		await request(server.server).post("/promos/activate").send({ code, email });

		const res = await request(server.server)
			.post("/promos/activate")
			.send({ code, email });

		expect(res.status).toBe(409);
		expect(res.body.message).toContain("already activated");
	});

	// 5. RACE CONDITION: Проверка атомарности
	it("should handle race condition: only 5 out of 10 requests should succeed", async () => {
		const code = "RACE_CODE";
		await prisma.promoCode.create({
			data: {
				code,
				discount: 10,
				limit: 5,
				expiresAt: new Date(Date.now() + 86400000),
			},
		});

		const tasks = Array.from({ length: 10 }).map((_, i) =>
			request(server.server)
				.post("/promos/activate")
				.send({ code, email: `user${i}@test.com` }),
		);

		const results = await Promise.all(tasks);
		const successCount = results.filter((r) => r.status === 200).length;

		expect(successCount).toBe(5);

		const finalPromo = await prisma.promoCode.findUnique({ where: { code } });
		expect(finalPromo?.usedCount).toBe(5);
	});
});
