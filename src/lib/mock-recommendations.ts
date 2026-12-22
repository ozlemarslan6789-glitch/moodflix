import { MAX_RECOMMENDATIONS, type RecommendationItem, type RecommendationList } from "@/lib/schemas";

interface MoodPool {
  id: string;
  keywords: RegExp[];
  movies: RecommendationList;
}

const MOOD_POOLS: readonly MoodPool[] = [
  {
    id: "uplifting",
    keywords: [
      /içimi ısıt|icimi isit|umut|iyi hisset|moral|sıcak|sicak|dostluk|ilham|iyileş|iyiles|yalnız|yalniz/u,
    ],
    movies: [
      {
        title: "The Intouchables",
        year: 2011,
        reason: "Sıcak dostluğu ve mizahıyla modunu hızlıca yükselten bir enerji taşır.",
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
      {
        title: "Paddington 2",
        year: 2017,
        reason: "Saf nezaketi ve neşeli temposuyla günün tüm yorgunluğunu alır.",
      },
      {
        title: "Chef",
        year: 2014,
        reason: "Yolculuk, müzik ve tutkuyla dolu rahatlatıcı bir iyi hissetme hikâyesi sunar.",
      },
      {
        title: "Good Will Hunting",
        year: 1997,
        reason: "İyileşme ve insan bağları üzerine samimi, umut veren bir atmosfer kurar.",
      },
      {
        title: "Green Book",
        year: 2018,
        reason: "Beklenmedik bir dostluk üzerinden sıcak ve keyifli bir yol hikâyesi anlatır.",
      },
    ],
  },
  {
    id: "romance_sad",
    keywords: [
      /aşk|ask|romantik|mutsuz|ağla|agla|hüzün|huzun|melankoli|kalp|ayrılık|ayrilik|duygusal|dram/u,
    ],
    movies: [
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
      {
        title: "Past Lives",
        year: 2023,
        reason: "Kader, özlem ve yarım kalan duygular üzerine dingin ama çok etkileyici bir anlatım sunar.",
      },
      {
        title: "Her",
        year: 2013,
        reason: "Modern yalnızlığı ve yakınlık arayışını yumuşak, melankolik bir tonda işler.",
      },
    ],
  },
  {
    id: "comedy",
    keywords: [/komedi|eğlen|eglen|mutlu|neşe|nese|gülmek|gulmek|kahkaha|hafif|kafamı dağıt|kafami dagit/u],
    movies: [
      {
        title: "The Grand Budapest Hotel",
        year: 2014,
        reason: "Renkli dünyası ve ince mizahıyla keyifli bir kaçış sağlar.",
      },
      {
        title: "Game Night",
        year: 2018,
        reason: "Tempolu temposu ve zekice esprileriyle kahkaha garantili bir akşam sunar.",
      },
      {
        title: "Palm Springs",
        year: 2020,
        reason: "Zaman döngüsü fikrini hafif, enerjik ve çok eğlenceli bir tonda işler.",
      },
      {
        title: "Knives Out",
        year: 2019,
        reason: "Kıvrak diyalogları ve eğlenceli karakterleriyle zihni yormadan sürükler.",
      },
      {
        title: "Superbad",
        year: 2007,
        reason: "Samimi dostluk mizahıyla tempolu ve bol kahkahalı bir deneyim yaşatır.",
      },
      {
        title: "21 Jump Street",
        year: 2012,
        reason: "Yüksek enerjisi ve parodi mizahıyla kafanı tamamen dağıtır.",
      },
      {
        title: "Crazy, Stupid, Love.",
        year: 2011,
        reason: "Sıcak ilişkiler ve akıcı esprilerle keyifli bir romantik komedi atmosferi sunar.",
      },
    ],
  },
  {
    id: "thriller_mystery",
    keywords: [/gerilim|gizem|polisiye|dedektif|suç|suc|merak|sürükle|surukle|yağmur|yagmur/u],
    movies: [
      {
        title: "Parasite",
        year: 2019,
        reason: "Sürükleyici temposu ve keskin anlatımıyla başından sonuna merak uyandırır.",
      },
      {
        title: "Prisoners",
        year: 2013,
        reason: "Karanlık atmosferi ve güçlü oyunculuklarıyla gerilimi adım adım tırmandırır.",
      },
      {
        title: "Gone Girl",
        year: 2014,
        reason: "Keskin kurgusu ve gizemli tonuyla dikkatini ekrana kilitler.",
      },
      {
        title: "Zodiac",
        year: 2007,
        reason: "Titiz dedektiflik atmosferiyle yağmurlu bir geceye çok yakışır.",
      },
      {
        title: "Shutter Island",
        year: 2010,
        reason: "Sisli, tekinsiz havası ve psikolojik gerilimiyle içine çeker.",
      },
      {
        title: "Memories of Murder",
        year: 2003,
        reason: "Gerçekçi atmosferi ve kara mizah dokunuşlarıyla unutulmaz bir gizem sunar.",
      },
      {
        title: "The Prestige",
        year: 2006,
        reason: "Rekabet ve gizem dolu dünyasıyla son ana kadar merakı diri tutar.",
      },
    ],
  },
  {
    id: "scifi",
    keywords: [/bilim kurgu|uzay|gelecek|zaman|yapay zeka|distopya|evren/u],
    movies: [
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
        title: "Blade Runner 2049",
        year: 2017,
        reason: "Büyüleyici görsel dünyasıyla atmosferik bir bilim kurgu deneyimi yaşatır.",
      },
      {
        title: "Ex Machina",
        year: 2014,
        reason: "Minimalist mekânı ve yoğun zihin oyunlarıyla gerilimli bir bilim kurgu sunar.",
      },
      {
        title: "The Martian",
        year: 2015,
        reason: "Zekâ, mizah ve hayatta kalma azmini birleştiren çok akıcı bir uzay macerasıdır.",
      },
      {
        title: "Dune",
        year: 2021,
        reason: "Dev ölçekli ses ve görüntü tasarımıyla bambaşka bir evrene taşır.",
      },
    ],
  },
  {
    id: "horror",
    keywords: [/korku|ürpert|urpert|hayalet|canavar|kabus|karanlık|karanlik|psikolojik korku/u],
    movies: [
      {
        title: "Get Out",
        year: 2017,
        reason: "Zekice kurgulanmış gerilimi ve tekinsiz atmosferiyle koltuğa çiviler.",
      },
      {
        title: "A Quiet Place",
        year: 2018,
        reason: "Sessizliği bir gerilim aracına dönüştürerek nefes tutturur.",
      },
      {
        title: "The Conjuring",
        year: 2013,
        reason: "Klasik doğaüstü korku atmosferini ustaca yönetilen sahnelerle yaşatır.",
      },
      {
        title: "Hereditary",
        year: 2018,
        reason: "Ağır ve rahatsız edici atmosferiyle uzun süre akıldan çıkmaz.",
      },
      {
        title: "Talk to Me",
        year: 2022,
        reason: "Modern, tempolu ve yüksek gerilimli bir doğaüstü korku deneyimi sunar.",
      },
      {
        title: "The Shining",
        year: 1980,
        reason: "İzole otel atmosferi ve hipnotik görsel diliyle zamansız bir korku klasiğidir.",
      },
      {
        title: "It Follows",
        year: 2014,
        reason: "Sürekli takip edilme hissini synth müziklerle birleştiren özgün bir korkudur.",
      },
    ],
  },
  {
    id: "action",
    keywords: [/aksiyon|macera|adrenalin|hızlı|hizli|heyecan|soygun|dövüş|dovus|savaş|savas/u],
    movies: [
      {
        title: "Mad Max: Fury Road",
        year: 2015,
        reason: "Durmayan temposu ve görkemli aksiyon koreografisiyle saf adrenalin verir.",
      },
      {
        title: "John Wick",
        year: 2014,
        reason: "Neon ışıklı dünyası ve akıcı dövüş sahneleriyle temposunu hiç düşürmez.",
      },
      {
        title: "Top Gun: Maverick",
        year: 2022,
        reason: "Yüksek tempolu uçuş sahneleri ve enerjisiyle büyük ekran heyecanı yaşatır.",
      },
      {
        title: "Baby Driver",
        year: 2017,
        reason: "Müzikle birebir uyumlu kurgusu ve araba kovalamacalarıyla çok ritmiktir.",
      },
      {
        title: "Edge of Tomorrow",
        year: 2014,
        reason: "Zekice kurulmuş aksiyon döngüsüyle hem eğlenceli hem sürükleyicidir.",
      },
      {
        title: "Mission: Impossible - Fallout",
        year: 2018,
        reason: "Nefes kesen dublör sahneleriyle başından sonuna yüksek gerilim sunar.",
      },
      {
        title: "Gladiator",
        year: 2000,
        reason: "Epik atmosferi ve güçlü müzikleriyle görkemli bir macera yaşatır.",
      },
    ],
  },
  {
    id: "animation",
    keywords: [/animasyon|çizgi|cizgi|nostalji|aile|masal|fantastik|anime|hayal/u],
    movies: [
      {
        title: "Spirited Away",
        year: 2001,
        reason: "Büyülü dünyası ve hayal gücüyle her yaştan izleyiciyi içine çeker.",
      },
      {
        title: "Coco",
        year: 2017,
        reason: "Renkli görselliği, müzikleri ve aile sıcaklığıyla kalbe dokunur.",
      },
      {
        title: "Soul",
        year: 2020,
        reason: "Hayatın küçük anlamlarına odaklanan caz tınılı zarif bir yolculuk sunar.",
      },
      {
        title: "Spider-Man: Into the Spider-Verse",
        year: 2018,
        reason: "Çarpıcı görsel stili ve enerjik temposuyla animasyona bambaşka bir soluk getirir.",
      },
      {
        title: "Your Name.",
        year: 2016,
        reason: "Görsel şöleni ve duygusal atmosferiyle çok etkileyici bir anime deneyimi sunar.",
      },
      {
        title: "WALL·E",
        year: 2008,
        reason: "Az diyalogla çok şey anlatan sıcak ve nostaljik bir başyapıttır.",
      },
      {
        title: "Howl's Moving Castle",
        year: 2004,
        reason: "Masalsı atmosferi ve müzikleriyle huzurlu bir hayal dünyasına taşır.",
      },
    ],
  },
];

function shuffleItems(items: readonly RecommendationItem[]): RecommendationItem[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function getMockRecommendations(
  mood: string,
  excludeTitles: readonly string[] = []
): RecommendationList {
  const normalized = mood.toLocaleLowerCase("tr-TR");
  const excludedSet = new Set(excludeTitles.map((t) => t.toLocaleLowerCase("tr-TR").trim()));

  const scoredPools = MOOD_POOLS.map((pool) => {
    let score = 0;
    for (const pattern of pool.keywords) {
      const matches = normalized.match(new RegExp(pattern.source, "gu"));
      if (matches) score += matches.length;
    }
    return { pool, score };
  }).sort((a, b) => b.score - a.score);

  const orderedPools =
    scoredPools[0].score > 0
      ? scoredPools.map((entry) => entry.pool)
      : [
          MOOD_POOLS[0],
          MOOD_POOLS[2],
          MOOD_POOLS[3],
          MOOD_POOLS[4],
          MOOD_POOLS[1],
          MOOD_POOLS[6],
          MOOD_POOLS[7],
          MOOD_POOLS[5],
        ];

  const selected: RecommendationItem[] = [];
  const seen = new Set<string>(excludedSet);

  for (const pool of orderedPools) {
    for (const movie of shuffleItems(pool.movies)) {
      const key = movie.title.toLocaleLowerCase("tr-TR");
      if (seen.has(key)) continue;
      seen.add(key);
      selected.push(movie);
      if (selected.length >= MAX_RECOMMENDATIONS) {
        return selected;
      }
    }
  }

  return selected;
}
