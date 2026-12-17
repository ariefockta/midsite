import { afterEach, describe, expect, it } from "vitest";
import { buildPoolOptions } from "@midsite/database";

const originalEnv = { ...process.env };

afterEach(() => {
  for (const key of Object.keys(process.env)) delete process.env[key];
  Object.assign(process.env, originalEnv);
});

describe("PostgreSQL pool configuration", () => {
  it("prefers DATABASE_URL when supplied", () => {
    process.env.DATABASE_URL = "postgresql://app:secret@db.example:5432/midsite";
    process.env.DATABASE_SSL = "true";
    expect(buildPoolOptions()).toMatchObject({
      connectionString: "postgresql://app:secret@db.example:5432/midsite",
      ssl: { rejectUnauthorized: true },
    });
  });

  it("supports component credentials for local and Docker deployments", () => {
    delete process.env.DATABASE_URL;
    process.env.POSTGRES_HOST = "postgres";
    process.env.POSTGRES_PORT = "5432";
    process.env.POSTGRES_USER = "midsite";
    process.env.POSTGRES_PASSWORD = "p@ss:/word";
    process.env.POSTGRES_DB = "midsite";
    expect(buildPoolOptions()).toMatchObject({
      host: "postgres",
      port: 5432,
      user: "midsite",
      password: "p@ss:/word",
      database: "midsite",
    });
  });

  it("fails clearly when neither URL nor required database fields are configured", () => {
    delete process.env.DATABASE_URL;
    delete process.env.POSTGRES_USER;
    delete process.env.POSTGRES_PASSWORD;
    delete process.env.POSTGRES_DB;
    expect(() => buildPoolOptions()).toThrow(/PostgreSQL credentials/);
  });
});
