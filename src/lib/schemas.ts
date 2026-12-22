import { z } from "zod";
import {
  MAX_CHAT_HISTORY_CONTENT_LENGTH,
  MAX_CHAT_HISTORY_ITEMS,
  MAX_CHAT_MESSAGE_LENGTH,
  MAX_MOOD_LENGTH,
  MAX_MOVIE_YEAR,
  MAX_RECOMMENDATIONS,
  MIN_MOVIE_YEAR,
  MIN_RECOMMENDATIONS,
} from "@/lib/constants";

export {
  MAX_CHAT_HISTORY_CONTENT_LENGTH,
  MAX_CHAT_HISTORY_ITEMS,
  MAX_CHAT_MESSAGE_LENGTH,
  MAX_MOOD_LENGTH,
  MAX_MOVIE_YEAR,
  MAX_RECOMMENDATIONS,
  MIN_MOVIE_YEAR,
  MIN_RECOMMENDATIONS,
};

export const moodSchema = z
  .string({ error: "Ruh hali metni zorunludur." })
  .max(MAX_MOOD_LENGTH, `Ruh hali en fazla ${MAX_MOOD_LENGTH} karakter olabilir.`)
  .trim()
  .min(1, "Lütfen ruh halinizi kısaca yazın.");

export const recommendRequestSchema = z.object({
  mood: moodSchema,
  excludeTitles: z.array(z.string().trim().min(1).max(120)).max(25).optional(),
});

export const movieIdSchema = z
  .number({ error: "Geçerli bir film kimliği gereklidir." })
  .int("Film kimliği tam sayı olmalıdır.")
  .positive("Film kimliği pozitif bir sayı olmalıdır.");

export const chatMessageSchema = z
  .string({ error: "Mesaj metni zorunludur." })
  .max(MAX_CHAT_MESSAGE_LENGTH, `Mesaj en fazla ${MAX_CHAT_MESSAGE_LENGTH} karakter olabilir.`)
  .trim()
  .min(1, "Mesaj boş bırakılamaz.");

export const chatHistoryItemSchema = z.object({
  role: z.enum(["user", "assistant"], {
    error: "Geçersiz sohbet mesajı rolü.",
  }),
  content: z
    .string({ error: "Sohbet geçmişi mesajı metin olmalıdır." })
    .max(
      MAX_CHAT_HISTORY_CONTENT_LENGTH,
      `Geçmiş mesajı en fazla ${MAX_CHAT_HISTORY_CONTENT_LENGTH} karakter olabilir.`
    )
    .trim()
    .min(1, "Geçmiş mesajı boş olamaz."),
});

export const chatRequestSchema = z.object({
  movieId: movieIdSchema,
  message: chatMessageSchema,
  history: z
    .array(chatHistoryItemSchema, {
      error: "Sohbet geçmişi geçerli bir liste olmalıdır.",
    })
    .max(
      MAX_CHAT_HISTORY_ITEMS,
      `Sohbet geçmişi en fazla ${MAX_CHAT_HISTORY_ITEMS} mesaj içerebilir.`
    )
    .default([]),
});

export const recommendationItemSchema = z.object({
  title: z
    .string({ error: "Film başlığı metin olmalıdır." })
    .trim()
    .min(1, "Film başlığı boş olamaz.")
    .max(200, "Film başlığı çok uzun."),
  year: z
    .number({ error: "Film yılı sayı olmalıdır." })
    .int("Film yılı tam sayı olmalıdır.")
    .min(MIN_MOVIE_YEAR, "Geçersiz film yılı.")
    .max(MAX_MOVIE_YEAR, "Geçersiz film yılı."),
  reason: z
    .string({ error: "Öneri nedeni metin olmalıdır." })
    .trim()
    .min(1, "Öneri nedeni boş olamaz.")
    .max(500, "Öneri nedeni çok uzun."),
});

export const recommendationListSchema = z
  .array(recommendationItemSchema, {
    error: "Öneri çıktısı bir film listesi olmalıdır.",
  })
  .min(MIN_RECOMMENDATIONS, `En az ${MIN_RECOMMENDATIONS} film önerisi gereklidir.`)
  .max(MAX_RECOMMENDATIONS, `En fazla ${MAX_RECOMMENDATIONS} film önerisi dönebilir.`);

export const verifiedMovieSchema = recommendationItemSchema.extend({
  id: movieIdSchema,
  posterUrl: z.url({ error: "Geçersiz afiş bağlantısı." }).nullable(),
});

export const recommendMoviesResponseSchema = z.object({
  crisis: z.literal(false).optional(),
  movies: z.array(verifiedMovieSchema).min(MIN_RECOMMENDATIONS).max(MAX_RECOMMENDATIONS),
});

export const recommendCrisisResponseSchema = z.object({
  crisis: z.literal(true),
  supportMessage: z
    .string({ error: "Destek mesajı metin olmalıdır." })
    .trim()
    .min(1, "Destek mesajı boş olamaz."),
  movies: z.array(verifiedMovieSchema).max(0),
});

export const recommendResponseSchema = z.union([
  recommendMoviesResponseSchema,
  recommendCrisisResponseSchema,
]);

export type RecommendRequest = z.infer<typeof recommendRequestSchema>;
export type ChatHistoryItem = z.infer<typeof chatHistoryItemSchema>;
export type ChatRequest = z.infer<typeof chatRequestSchema>;
export type RecommendationItem = z.infer<typeof recommendationItemSchema>;
export type RecommendationList = z.infer<typeof recommendationListSchema>;
export type VerifiedMovie = z.infer<typeof verifiedMovieSchema>;
export type RecommendMoviesResponse = z.infer<typeof recommendMoviesResponseSchema>;
export type RecommendCrisisResponse = z.infer<typeof recommendCrisisResponseSchema>;
export type RecommendResponse = z.infer<typeof recommendResponseSchema>;
