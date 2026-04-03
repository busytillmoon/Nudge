/**
 * Maps country names to ISO 3166-1 alpha-2 codes for flag emoji display.
 * Covers common event host countries.
 */
const COUNTRY_TO_CODE: Record<string, string> = {
  Canada: "CA",
  "United States": "US",
  "United States of America": "US",
  USA: "US",
  Singapore: "SG",
  "United Arab Emirates": "AE",
  UAE: "AE",
  "Hong Kong": "HK",
  Japan: "JP",
  "South Korea": "KR",
  Korea: "KR",
  Thailand: "TH",
  France: "FR",
  Portugal: "PT",
  "United Kingdom": "GB",
  UK: "GB",
  Germany: "DE",
  Australia: "AU",
  Argentina: "AR",
  Turkey: "TR",
  Switzerland: "CH",
  India: "IN",
  Nigeria: "NG",
  Kenya: "KE",
  Brazil: "BR",
  Mexico: "MX",
  Taiwan: "TW",
  China: "CN",
  Malaysia: "MY",
  Indonesia: "ID",
  Philippines: "PH",
  "Czech Republic": "CZ",
  Israel: "IL",
  "Saudi Arabia": "SA",
  Qatar: "QA",
  Ukraine: "UA",
  Poland: "PL",
  Austria: "AT",
  Norway: "NO",
  Finland: "FI",
  Sweden: "SE",
  Denmark: "DK",
  Romania: "RO",
  Greece: "GR",
  Italy: "IT",
  Spain: "ES",
  Netherlands: "NL",
  Belgium: "BE",
  "South Africa": "ZA",
  Colombia: "CO",
  Peru: "PE",
  Egypt: "EG",
  Morocco: "MA",
  "New Zealand": "NZ",
  Ireland: "IE",
  Iceland: "IS",
  Luxembourg: "LU",
  Hungary: "HU",
  Croatia: "HR",
  Slovenia: "SI",
  Slovakia: "SK",
  Bulgaria: "BG",
  Serbia: "RS",
  Estonia: "EE",
  Latvia: "LV",
  Lithuania: "LT",
  Russia: "RU",
  Vietnam: "VN",
};

function toAlpha2(country?: string | null): string | null {
  if (!country || typeof country !== "string") return null;
  const trimmed = country.trim();
  if (!trimmed) return null;
  // Already 2-letter code
  if (/^[A-Za-z]{2}$/.test(trimmed)) return trimmed.toUpperCase();
  // Lookup by name
  const code = COUNTRY_TO_CODE[trimmed] ?? COUNTRY_TO_CODE[trimmed.toLowerCase()];
  return code ?? null;
}

/** Convert ISO 3166-1 alpha-2 code to flag emoji (e.g. "CA" → 🇨🇦) */
function codeToFlagEmoji(code: string): string {
  return code
    .toUpperCase()
    .split("")
    .map((char) => String.fromCodePoint(127397 + char.charCodeAt(0)))
    .join("");
}

/**
 * Returns the flag emoji for a country, or null if unknown.
 * Accepts country name (e.g. "Canada") or ISO code (e.g. "CA").
 */
export function getCountryFlagEmoji(country?: string | null): string | null {
  const code = toAlpha2(country);
  return code ? codeToFlagEmoji(code) : null;
}

/** City name → country for flag lookup when only city is available */
const CITY_TO_COUNTRY: Record<string, string> = {
  Toronto: "Canada",
  Montréal: "Canada",
  Montreal: "Canada",
  Vancouver: "Canada",
  "New York": "United States",
  "San Francisco": "United States",
  Austin: "United States",
  Miami: "United States",
  Denver: "United States",
  "Los Angeles": "United States",
  Chicago: "United States",
  Singapore: "Singapore",
  Dubai: "United Arab Emirates",
  "Abu Dhabi": "United Arab Emirates",
  "Hong Kong": "Hong Kong",
  Tokyo: "Japan",
  Seoul: "South Korea",
  Bangkok: "Thailand",
  Paris: "France",
  Lisbon: "Portugal",
  London: "United Kingdom",
  Berlin: "Germany",
  Amsterdam: "Netherlands",
  Barcelona: "Spain",
  Madrid: "Spain",
  Sydney: "Australia",
  Melbourne: "Australia",
  "Mexico City": "Mexico",
  "São Paulo": "Brazil",
  "Buenos Aires": "Argentina",
  Zurich: "Switzerland",
  Vienna: "Austria",
  Prague: "Czech Republic",
  Warsaw: "Poland",
  Istanbul: "Turkey",
  "Tel Aviv": "Israel",
  Riyadh: "Saudi Arabia",
  Doha: "Qatar",
  Mumbai: "India",
  Bangalore: "India",
  Shanghai: "China",
  Beijing: "China",
  "Kuala Lumpur": "Malaysia",
  Jakarta: "Indonesia",
  Manila: "Philippines",
  Taipei: "Taiwan",
  Cannes: "France",
  Brussels: "Belgium",
  Bruxelles: "Belgium",
  Zug: "Switzerland",
  Davos: "Switzerland",
  Oslo: "Norway",
  Stockholm: "Sweden",
  Copenhagen: "Denmark",
  Helsinki: "Finland",
  Kyiv: "Ukraine",
  Rome: "Italy",
  Milan: "Italy",
  Munich: "Germany",
  Frankfurt: "Germany",
  Hamburg: "Germany",
  Athens: "Greece",
  Bucharest: "Romania",
  Lagos: "Nigeria",
  Nairobi: "Kenya",
  "Cape Town": "South Africa",
  Bogotá: "Colombia",
  Lima: "Peru",
};

/**
 * Returns the flag emoji for a city, using city→country mapping when country is not provided.
 */
export function getCountryFlagEmojiForLocation(
  country?: string | null,
  city?: string | null
): string | null {
  const flag = getCountryFlagEmoji(country);
  if (flag) return flag;
  const mappedCountry = city ? CITY_TO_COUNTRY[city] ?? CITY_TO_COUNTRY[city.trim()] : null;
  return getCountryFlagEmoji(mappedCountry);
}
