import { PrismaClient } from "@prisma/client";
import { ResultAsync } from "neverthrow";
import { DomainError } from "../core/errors";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";
import "dotenv/config";

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);

export const prisma = new PrismaClient({ adapter });

export function dbQuery<T>(promise: Promise<T>): ResultAsync<T, DomainError> {
	return ResultAsync.fromPromise(promise, (error) =>
		DomainError.internal(
			error instanceof Error ? error.message : "Database error",
		),
	);
}
