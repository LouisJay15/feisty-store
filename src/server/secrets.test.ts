import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Keys stay on the server. These checks read the source itself, so a slip —
 * a secret read outside a server-only module, a browser component importing
 * server code, a NEXT_PUBLIC_ variable — fails the tests before it can ship.
 * (`npm run privacy:check` then scans the built files a browser receives.)
 */

const root = process.cwd();

function files(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return files(full);
    return /\.(ts|tsx|mts|mjs)$/.test(name) && !/\.test\.ts$/.test(name) ? [full] : [];
  });
}

const source = [...files(path.join(root, "src")), ...files(path.join(root, "netlify"))].map((file) => ({
  file: path.relative(root, file),
  text: readFileSync(file, "utf8"),
}));

const SECRET_READ =
  /(process\.env\.|read\(")(SUPABASE_SECRET_KEY|SUPABASE_SERVICE_ROLE_KEY|PAYFAST_PASSPHRASE|PAYFAST_MERCHANT_KEY|PAYFAST_MERCHANT_ID)|serviceClient\(/;

describe("secrets", () => {
  it("are read only in server-only modules", () => {
    const offenders = source
      .filter(({ text }) => SECRET_READ.test(text))
      .filter(({ text }) => !text.includes('import "server-only";'))
      .map(({ file }) => file);
    expect(offenders).toEqual([]);
  });

  it("never reach browser code: client components import server modules for their types only", () => {
    const offenders = source
      .filter(({ text }) => /^["']use client["'];?/m.test(text))
      .flatMap(({ file, text }) =>
        [...text.matchAll(/^import\s+(?!type\b)[^;]*from\s+["']@\/server\/(?!actions\/)[^"']+["'];?$/gm)].map(
          (match) => `${file}: ${match[0]}`,
        ),
      );
    expect(offenders).toEqual([]);
  });

  it("are never exposed through NEXT_PUBLIC_ variables", () => {
    const offenders = source.filter(({ text }) => /process\.env\.NEXT_PUBLIC_/.test(text)).map(({ file }) => file);
    expect(offenders).toEqual([]);
  });

  it("have no values at all in .env.example, only blanks to fill in", () => {
    const example = readFileSync(path.join(root, ".env.example"), "utf8");
    const settings = example.split("\n").filter((entry) => /^[A-Z_]+=/.test(entry));
    expect(settings.map((line) => line.split("=")[0])).toEqual(
      expect.arrayContaining(["SUPABASE_SECRET_KEY", "PAYFAST_MERCHANT_KEY", "PAYFAST_PASSPHRASE"]),
    );
    for (const line of settings) expect(line, line).toMatch(/^[A-Z_]+=$/);
  });
});
