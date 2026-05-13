/**
 * Generate a passphrase using diceware-style word lists
 * More memorable than random passwords while maintaining security
 */
const WORD_LIST = [
  "alpha", "brave", "chair", "delta", "eagle", "flame", "grape", "heart", "ivory", "jewel",
  "karma", "lemon", "maple", "noble", "ocean", "pearl", "queen", "river", "storm", "tiger",
  "ultra", "vivid", "wheat", "xenon", "yacht", "zebra", "amber", "blaze", "cloud", "dance",
  "eagle", "frost", "gleam", "honor", "ivory", "jolly", "knack", "lunar", "magic", "noble",
  "ocean", "power", "quest", "royal", "shake", "tiger", "unity", "vivid", "water", "youth",
  "azure", "bloom", "charm", "drive", "ember", "fancy", "grape", "honey", "icing", "jewel",
  "kiosk", "light", "mango", "nitto", "olive", "piano", "quilt", "raven", "scale", "tasty",
  "umbra", "violet", "wheat", "xenon", "yacht", "zebra", "angel", "brave", "crisp", "dance",
  "eager", "frost", "giant", "honey", "ideal", "jolly", "kiosk", "lunar", "magic", "nerve",
  "olive", "piano", "quilt", "royal", "scale", "tasty", "umbra", "violet", "wheat", "xenon",
];

function getRandomWord(): string {
  return WORD_LIST[Math.floor(Math.random() * WORD_LIST.length)];
}

export interface PassphraseOptions {
  words: number;      // Number of words (default 4)
  separator: string;   // Separator between words (default "-")
  capitalize: boolean; // Capitalize words (default false)
  addNumber: boolean; // Add a number at end (default true)
}

export function generatePassphrase(options: PassphraseOptions): string {
  const { words = 4, separator = "-", capitalize = false, addNumber = true } = options;

  let phrase = Array.from({ length: words }, () => {
    const word = getRandomWord();
    return capitalize ? word.charAt(0).toUpperCase() + word.slice(1) : word;
  }).join(separator);

  if (addNumber) {
    phrase += Math.floor(Math.random() * 100);
  }

  return phrase;
}

export function estimatePassphraseStrength(passphrase: string): { entropy: number; timeToBreak: string } {
  // Simplified entropy calculation
  const wordCount = passphrase.split("-").length;
  const entropy = wordCount * Math.log2(WORD_LIST.length);

  let timeToBreak: string;
  if (entropy < 40) timeToBreak = "Instant";
  else if (entropy < 60) timeToBreak = "Seconds";
  else if (entropy < 80) timeToBreak = "Hours";
  else if (entropy < 100) timeToBreak = "Years";
  else timeToBreak = "Centuries";

  return { entropy: Math.round(entropy), timeToBreak };
}
