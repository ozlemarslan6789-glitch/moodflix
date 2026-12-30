import { z } from "zod";

if (typeof window !== "undefined") {
  throw new Error(
    "Güvenlik hatası: Sunucu ortam değişkenleri (src/lib/env.ts) istemci tarafında kullanılamaz."
  );
}

const PUBLIC_SECRET_PATTERN = /^NEXT_PUBLIC_.*(KEY|SECRET|TOKEN|ANTHROPIC|GEMINI|TMDB)/i;

const trimOrUndefined = (value: string | undefined): string | undefined => {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : undefined;
};

export const envSchema = z.object({
  GEMINI_API_KEY: z.string().min(1).optional(),
  GEMINI_MODEL_RECOMMEND: z.string().min(1).default("gemini-2.5-flash"),
  GEMINI_MODEL_CHAT: z.string().min(1).default("gemini-2.5-flash"),
  ANTHROPIC_API_KEY: z.string().min(1).optional(),
  ANTHROPIC_MODEL_RECOMMEND: z.string().min(1).default("claude-haiku-4-5-20251001"),
  ANTHROPIC_MODEL_CHAT: z.string().min(1).default("claude-sonnet-4-5-20250929"),
  TMDB_API_KEY: z
    .string({ error: "TMDB_API_KEY zorunludur (.env.local içinde tanımlayın)." })
    .min(1, "TMDB_API_KEY boş bırakılamaz."),
  RATE_LIMIT_PER_MIN: z.coerce
    .number({ error: "RATE_LIMIT_PER_MIN geçerli bir sayı olmalıdır." })
    .int("RATE_LIMIT_PER_MIN tam sayı olmalıdır.")
    .positive("RATE_LIMIT_PER_MIN pozitif bir tam sayı olmalıdır.")
    .max(1000, "RATE_LIMIT_PER_MIN en fazla 1000 olabilir.")
    .default(10),
});

export type Env = Readonly<z.infer<typeof envSchema>>;

function findLeakedPublicKeys(rawEnv: NodeJS.ProcessEnv): string[] {
  return Object.keys(rawEnv).filter(
    (key) => PUBLIC_SECRET_PATTERN.test(key) && Boolean(trimOrUndefined(rawEnv[key]))
  );
}

export function parseEnv(rawEnv: NodeJS.ProcessEnv = process.env): Env {
  const leakedKeys = findLeakedPublicKeys(rawEnv);
  if (leakedKeys.length > 0) {
    throw new Error(
      `Güvenlik hatası: Gizli anahtarlar NEXT_PUBLIC_ önekiyle tanımlanamaz (${leakedKeys.join(", ")}).`
    );
  }

  const result = envSchema.safeParse({
    GEMINI_API_KEY: trimOrUndefined(rawEnv.GEMINI_API_KEY),
    GEMINI_MODEL_RECOMMEND: trimOrUndefined(rawEnv.GEMINI_MODEL_RECOMMEND),
    GEMINI_MODEL_CHAT: trimOrUndefined(rawEnv.GEMINI_MODEL_CHAT),
    ANTHROPIC_API_KEY: trimOrUndefined(rawEnv.ANTHROPIC_API_KEY),
    ANTHROPIC_MODEL_RECOMMEND: trimOrUndefined(rawEnv.ANTHROPIC_MODEL_RECOMMEND),
    ANTHROPIC_MODEL_CHAT: trimOrUndefined(rawEnv.ANTHROPIC_MODEL_CHAT),
    TMDB_API_KEY: trimOrUndefined(rawEnv.TMDB_API_KEY),
    RATE_LIMIT_PER_MIN: trimOrUndefined(rawEnv.RATE_LIMIT_PER_MIN),
  });

  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `  - ${issue.path.join(".") || "env"}: ${issue.message}`)
      .join("\n");

    throw new Error(
      `Ortam değişkeni doğrulama hatası! Lütfen .env.local dosyasını kontrol edin (.env.example referans alınabilir):\n${details}`
    );
  }

  return Object.freeze(result.data);
}

export const env: Env = parseEnv(process.env);
