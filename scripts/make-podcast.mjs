import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const date = process.argv[2];
if (!/^\d{4}-\d{2}-\d{2}$/.test(date || "")) throw new Error("Gebruik: node scripts/make-podcast.mjs YYYY-MM-DD");
const lesson = JSON.parse(readFileSync(new URL(`../content/daily/${date}.json`, import.meta.url), "utf8"));
if (lesson.date !== date) throw new Error("Datum in lesbestand wijkt af");
const out = new URL("../content/audio/", import.meta.url);
mkdirSync(out, { recursive: true });
const spokenDate = new Intl.DateTimeFormat("nl-NL", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Amsterdam" }).format(new Date(`${date}T12:00:00Z`));
const script = [
  `Welkom bij The Daily Stoïc, de luisterles van ${spokenDate}. Vandaag: ${lesson.title}.`,
  `De gedachte komt van ${lesson.knowledgeAnchor.name}. In mijn eigen Nederlandse parafrase: ${lesson.passage}`,
  lesson.explain,
  `Een situatie van nu. ${lesson.modernExample.situation}`,
  `De automatische reactie: ${lesson.modernExample.automatic}`,
  `Een stoïcijnse reactie: ${lesson.modernExample.stoic}`,
  `Een kleine oefening voor vandaag. ${lesson.exercise}`,
  `Neem deze vraag mee: ${lesson.reflection}`,
  `Onthoud: ${lesson.remember}`,
  `De bron van deze les is ${lesson.source.label}. Je vindt de link in de app. Tot morgen.`
].join("\n\n");
const temp = mkdtempSync(join(tmpdir(), "daily-stoic-audio-"));
try {
  const textPath = join(temp, "script.txt");
  const aiffPath = join(temp, "speech.aiff");
  writeFileSync(textPath, script + "\n");
  const speech = spawnSync("say", ["-v", "Xander", "-r", "165", "-f", textPath, "-o", aiffPath], { stdio: "inherit" });
  if (speech.status !== 0) throw new Error("Nederlandse spraakopname mislukt");
  const outputPath = new URL(`${date}.mp3`, out).pathname;
  const encoded = spawnSync("ffmpeg", ["-v", "error", "-y", "-i", aiffPath, "-codec:a", "libmp3lame", "-b:a", "96k", "-ar", "44100", "-ac", "1", outputPath], { stdio: "inherit" });
  if (encoded.status !== 0) throw new Error("MP3-omzetting mislukt");
  console.log(`Podcast gemaakt: content/audio/${date}.mp3`);
} finally {
  rmSync(temp, { recursive: true, force: true });
}
