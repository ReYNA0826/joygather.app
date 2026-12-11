/** Built-in Christmas trivia pack. Facts only; each entry exists in ES and EN. */
export interface TriviaQuestion { prompt: string; options: string[]; correct: number }

const PACK: { es: TriviaQuestion; en: TriviaQuestion }[] = [
  { es: { prompt: "¿En qué país se originó la tradición del árbol de Navidad decorado?", options: ["Alemania", "Italia", "México", "Noruega"], correct: 0 },
    en: { prompt: "In which country did the decorated Christmas tree tradition begin?", options: ["Germany", "Italy", "Mexico", "Norway"], correct: 0 } },
  { es: { prompt: "¿Cómo se llama el reno de nariz roja de Santa Claus?", options: ["Cometa", "Rodolfo", "Bailarín", "Relámpago"], correct: 1 },
    en: { prompt: "What is the name of Santa's red-nosed reindeer?", options: ["Comet", "Rudolph", "Dancer", "Blitzen"], correct: 1 } },
  { es: { prompt: "¿De qué país es originaria la flor de Nochebuena (poinsettia)?", options: ["España", "Brasil", "México", "Filipinas"], correct: 2 },
    en: { prompt: "Which country is the poinsettia native to?", options: ["Spain", "Brazil", "Mexico", "Philippines"], correct: 2 } },
  { es: { prompt: "¿Cuántos días dura la canción \"Los doce días de Navidad\"?", options: ["10", "12", "7", "24"], correct: 1 },
    en: { prompt: "How many days are in \"The Twelve Days of Christmas\"?", options: ["10", "12", "7", "24"], correct: 1 } },
  { es: { prompt: "¿Qué día se celebra el Día de Reyes?", options: ["24 de diciembre", "31 de diciembre", "6 de enero", "2 de febrero"], correct: 2 },
    en: { prompt: "On which day is Three Kings' Day (Epiphany) celebrated?", options: ["December 24", "December 31", "January 6", "February 2"], correct: 2 } },
  { es: { prompt: "¿Quién escribió \"Cuento de Navidad\" (A Christmas Carol)?", options: ["Mark Twain", "Charles Dickens", "Jane Austen", "Lewis Carroll"], correct: 1 },
    en: { prompt: "Who wrote \"A Christmas Carol\"?", options: ["Mark Twain", "Charles Dickens", "Jane Austen", "Lewis Carroll"], correct: 1 } },
  { es: { prompt: "En México, ¿cuántas posadas se celebran antes de Navidad?", options: ["3", "7", "9", "12"], correct: 2 },
    en: { prompt: "In Mexico, how many posadas are celebrated before Christmas?", options: ["3", "7", "9", "12"], correct: 2 } },
  { es: { prompt: "¿Cómo se llama el avaro protagonista de \"Cuento de Navidad\"?", options: ["Ebenezer Scrooge", "El Grinch", "Jack Skellington", "Kevin McCallister"], correct: 0 },
    en: { prompt: "What is the name of the miser in \"A Christmas Carol\"?", options: ["Ebenezer Scrooge", "The Grinch", "Jack Skellington", "Kevin McCallister"], correct: 0 } },
  { es: { prompt: "¿En qué idioma se escribió originalmente \"Noche de paz\"?", options: ["Inglés", "Alemán", "Latín", "Francés"], correct: 1 },
    en: { prompt: "In which language was \"Silent Night\" originally written?", options: ["English", "German", "Latin", "French"], correct: 1 } },
  { es: { prompt: "En España, ¿cuántas uvas se comen a las doce en Nochevieja?", options: ["7", "10", "12", "13"], correct: 2 },
    en: { prompt: "In Spain, how many grapes are eaten at midnight on New Year's Eve?", options: ["7", "10", "12", "13"], correct: 2 } },
  { es: { prompt: "¿Qué ciudad dona cada año el árbol de Trafalgar Square en Londres?", options: ["Oslo", "Estocolmo", "Copenhague", "Helsinki"], correct: 0 },
    en: { prompt: "Which city gives London its Trafalgar Square Christmas tree each year?", options: ["Oslo", "Stockholm", "Copenhagen", "Helsinki"], correct: 0 } },
  { es: { prompt: "En la película \"Mi pobre angelito\", ¿a qué ciudad viaja la familia?", options: ["Londres", "Roma", "París", "Madrid"], correct: 2 },
    en: { prompt: "In \"Home Alone\", which city does the family fly to?", options: ["London", "Rome", "Paris", "Madrid"], correct: 2 } },
];

export function christmasPack(lang: string): TriviaQuestion[] {
  const l = lang.startsWith("en") ? "en" : "es";
  return PACK.map((p) => p[l]);
}

/** Same rules the server enforces in tq_create_game. */
export function isValidQuestion(q: TriviaQuestion): boolean {
  const p = q.prompt.trim();
  return p.length >= 1 && p.length <= 300 && q.options.length >= 2 && q.options.length <= 4
    && q.options.every((o) => o.trim().length >= 1 && o.trim().length <= 120)
    && Number.isInteger(q.correct) && q.correct >= 0 && q.correct < q.options.length;
}
