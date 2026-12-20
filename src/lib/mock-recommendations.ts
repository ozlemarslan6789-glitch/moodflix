import { MAX_RECOMMENDATIONS, type RecommendationList } from "@/lib/schemas";

const ROMANCE_SAD_MOVIES: RecommendationList = [
  {
    title: "Before Sunrise",
    year: 1995,
    reason:
      "Viyana sokaklarında geçen içten sohbetleriyle hüzünlü ama umut dolu bir aşk hissi verir.",
  },
  {
    title: "Eternal Sunshine of the Spotless Mind",
    year: 2004,
    reason: "Aşkın izlerini ve kırılganlığını derin bir duygusal atmosferle hissettirir.",
  },
  {
    title: "About Time",
    year: 2013,
    reason: "Hem gözleri dolduran hem de sevginin değerini hatırlatan sıcak bir hikâye sunar.",
  },
  {
    title: "La La Land",
    year: 2016,
    reason: "Müzikleri ve melankolik aşk tonuyla duygularına zarifçe eşlik eder.",
  },
  {
    title: "The Notebook",
    year: 2004,
    reason: "Duygusal yoğunluğu yüksek, klasik ve içten bir aşk filmi deneyimi sunar.",
  },
];

const UPLIFTING_MOVIES: RecommendationList = [
  {
    title: "The Intouchables",
    year: 2011,
    reason: "Sıcak dostluğu ve mizahıyla modunu hızlıca yükselten bir enerji taşır.",
  },
  {
    title: "The Grand Budapest Hotel",
    year: 2014,
    reason: "Renkli dünyası ve ince mizahıyla keyifli bir kaçış sağlar.",
  },
  {
    title: "Amélie",
    year: 2001,
    reason: "Küçük mutluluklara odaklanan masalsı havasıyla yüzünü güldürür.",
  },
  {
    title: "Little Miss Sunshine",
    year: 2006,
    reason: "Samimi aile yolculuğuyla hem güldürür hem de içini ısıtır.",
  },
  {
    title: "The Secret Life of Walter Mitty",
    year: 2013,
    reason: "İlham veren atmosferiyle taze bir başlangıç duygusu uyandırır.",
  },
];

const SCI_FI_THRILLER_MOVIES: RecommendationList = [
  {
    title: "Arrival",
    year: 2016,
    reason: "Sakin ama derinlikli anlatımıyla zihnini tamamen içine çeker.",
  },
  {
    title: "Interstellar",
    year: 2014,
    reason: "Görkemli atmosferi ve güçlü duygusal bağıyla nefes kesen bir yolculuk sunar.",
  },
  {
    title: "Inception",
    year: 2010,
    reason: "Yüksek temposu ve katmanlı kurgusuyla dikkatini bir an bile dağıtmaz.",
  },
  {
    title: "Parasite",
    year: 2019,
    reason: "Sürükleyici temposu ve keskin anlatımıyla başından sonuna merak uyandırır.",
  },
  {
    title: "Blade Runner 2049",
    year: 2017,
    reason: "Büyüleyici görsel dünyasıyla atmosferik bir bilim kurgu deneyimi yaşatır.",
  },
];

export function getMockRecommendations(
  mood: string,
  excludeTitles: readonly string[] = []
): RecommendationList {
  const normalized = mood.toLocaleLowerCase("tr-TR");
  const excludedSet = new Set(excludeTitles.map((t) => t.toLocaleLowerCase("tr-TR").trim()));

  let pool: RecommendationList;
  if (/(aşk|ask|romantik|mutsuz|ağla|agla|hüzün|huzun|yalnız|yalniz)/u.test(normalized)) {
    pool = [...ROMANCE_SAD_MOVIES, ...UPLIFTING_MOVIES];
  } else if (/(komedi|eğlen|eglen|mutlu|neşe|nese|gülmek|gulmek)/u.test(normalized)) {
    pool = [...UPLIFTING_MOVIES, ...ROMANCE_SAD_MOVIES];
  } else {
    pool = [...SCI_FI_THRILLER_MOVIES, ...UPLIFTING_MOVIES];
  }

  return pool
    .filter((movie) => !excludedSet.has(movie.title.toLocaleLowerCase("tr-TR")))
    .slice(0, MAX_RECOMMENDATIONS);
}
