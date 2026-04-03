import { ok, err } from "neverthrow";
import { prisma, dbQuery } from "../infrastructure/prisma";
import { DomainError } from "../core/errors";
import type {
	CreatePromoInput,
	ActivatePromoInput,
} from "../schemas/promo.schema";

export const createPromo = (data: CreatePromoInput) => {
	return dbQuery(prisma.promoCode.create({ data })).mapErr((e) =>
		e.message.includes("P2002")
			? DomainError.conflict(`Code ${data.code} already exists`)
			: e,
	);
};

export const getPromoList = () =>
	dbQuery(prisma.promoCode.findMany({ orderBy: { createdAt: "desc" } }));

export const activatePromo = (input: ActivatePromoInput) => {
	return dbQuery(prisma.promoCode.findUnique({ where: { code: input.code } }))
		.andThen(promo => {
			if (!promo) return err(DomainError.notFound('Promo code not found'));
			if (new Date() > promo.expiresAt) return err(DomainError.expired());
			if (promo.usedCount >= promo.limit) return err(DomainError.limitExceeded());

			return ok(promo);
		})
		.andThen(promo => {
			return dbQuery(
				prisma.$transaction(async (tx) => {
					const existing = await tx.activation.findFirst({
						where: { promoId: promo.id, email: input.email }
					});
					if (existing) throw new Error('ALREADY_ACTIVATED');

					await tx.promoCode.update({
						where: {
							id: promo.id,
							usedCount: { lt: promo.limit }
						},
						data: { usedCount: { increment: 1 } }
					});

					return tx.activation.create({
						data: { promoId: promo.id, email: input.email }
					});
				})
			).mapErr(e => {
				if (e.message.includes('P2025')) {
					return DomainError.limitExceeded();
				}
				if (e.message.includes('ALREADY_ACTIVATED') || e.message.includes('P2002')) {
					return DomainError.conflict('This email has already activated this promo code');
				}
				return e;
			});
		});
};
