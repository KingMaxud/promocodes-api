import { z } from "zod";

export const CreatePromoSchema = z.object({
	code: z
		.string()
		.min(3)
		.max(20)
		.transform((v) => v.toUpperCase()),
	discount: z.number().min(1).max(100),
	limit: z.number().int().positive(),
	expiresAt: z.iso.datetime(),
});

export const ActivatePromoSchema = z.object({
	code: z.string().toUpperCase(),
	email: z.email(),
});

export type CreatePromoInput = z.infer<typeof CreatePromoSchema>;
export type ActivatePromoInput = z.infer<typeof ActivatePromoSchema>;
