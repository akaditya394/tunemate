/**
 * Sample listeners and playlists used only as a test fixture for the scoring code (seed-sanity.test.ts).
 * Nothing here is written to the database. Song titles/years/genres are approximate public facts.
 */

type A = { name: string; genres: string[] };

export const ARTISTS: Record<string, A> = {
  arijit: { name: "Arijit Singh", genres: ["filmi", "modern bollywood"] },
  kuhad: { name: "Prateek Kuhad", genres: ["indian indie", "indie folk"] },
  rahman: { name: "A.R. Rahman", genres: ["filmi", "indian soundtrack"] },
  lifafa: { name: "Lifafa", genres: ["indian indie", "indian electronic"] },
  diljit: { name: "Diljit Dosanjh", genres: ["punjabi pop", "bhangra"] },
  apdhillon: { name: "AP Dhillon", genres: ["punjabi hip hop", "punjabi pop"] },
  pritam: { name: "Pritam", genres: ["filmi", "modern bollywood"] },
  shreya: { name: "Shreya Ghoshal", genres: ["filmi", "modern bollywood"] },
  phoebe: { name: "Phoebe Bridgers", genres: ["indie folk", "indie pop"] },
  boniver: { name: "Bon Iver", genres: ["indie folk", "chamber pop"] },
  mitski: { name: "Mitski", genres: ["indie rock", "art pop"] },
  national: { name: "The National", genres: ["indie rock", "chamber pop"] },
  arctic: { name: "Arctic Monkeys", genres: ["indie rock", "garage rock"] },
  strokes: { name: "The Strokes", genres: ["indie rock", "garage rock"] },
  tame: { name: "Tame Impala", genres: ["psychedelic rock", "indie rock"] },
  badbunny: { name: "Bad Bunny", genres: ["reggaeton", "latin trap"] },
  rosalia: { name: "Rosalía", genres: ["latin pop", "flamenco"] },
  balvin: { name: "J Balvin", genres: ["reggaeton", "latin pop"] },
  karolg: { name: "Karol G", genres: ["reggaeton", "latin pop"] },
  daftpunk: { name: "Daft Punk", genres: ["french house", "electronic"] },
  justice: { name: "Justice", genres: ["french house", "electronic"] },
  fredagain: { name: "Fred again..", genres: ["house", "electronic"] },
  bonobo: { name: "Bonobo", genres: ["downtempo", "electronic"] },
  sza: { name: "SZA", genres: ["r&b", "neo soul"] },
  frank: { name: "Frank Ocean", genres: ["r&b", "neo soul"] },
  caesar: { name: "Daniel Caesar", genres: ["r&b", "neo soul"] },
  her: { name: "H.E.R.", genres: ["r&b"] },
  kendrick: { name: "Kendrick Lamar", genres: ["hip hop", "west coast rap"] },
  cole: { name: "J. Cole", genres: ["hip hop", "conscious hip hop"] },
  tyler: { name: "Tyler, The Creator", genres: ["hip hop", "alternative hip hop"] },
  fleetwood: { name: "Fleetwood Mac", genres: ["classic rock", "soft rock"] },
  queen: { name: "Queen", genres: ["classic rock", "glam rock"] },
  zeppelin: { name: "Led Zeppelin", genres: ["classic rock", "hard rock"] },
  floyd: { name: "Pink Floyd", genres: ["classic rock", "progressive rock"] },
  taylor: { name: "Taylor Swift", genres: ["pop"] },
  harry: { name: "Harry Styles", genres: ["pop"] },
  // Global hits that almost everyone has: they should NOT make people look like twins.
  weeknd: { name: "The Weeknd", genres: ["pop", "canadian pop"] },
  dua: { name: "Dua Lipa", genres: ["pop", "dance pop"] },
  edsheeran: { name: "Ed Sheeran", genres: ["pop"] },
};

type T = [title: string, artists: string[], year: number];

const HITS: T[] = [
  ["Blinding Lights", ["weeknd"], 2019],
  ["Levitating", ["dua"], 2020],
  ["Shape of You", ["edsheeran"], 2017],
];

export interface SeedUser {
  slug: string;
  name: string;
  bio: string;
  city: string | null;
  playlists: { title: string; description: string; tracks: T[] }[];
}

export const USERS: SeedUser[] = [
  {
    slug: "priya",
    name: "Priya",
    bio: "Arijit on repeat, indie gigs on weekends.",
    city: "Bengaluru",
    playlists: [
      {
        title: "Monsoon Feels",
        description: "Rainy-day Bollywood and Indian indie.",
        tracks: [
          ["Tum Hi Ho", ["arijit"], 2013],
          ["Channa Mereya", ["arijit"], 2016],
          ["Agar Tum Saath Ho", ["arijit", "rahman"], 2015],
          ["Kasoor", ["kuhad"], 2020],
          ["cold/mess", ["kuhad"], 2018],
          ["Tum Jab Paas", ["kuhad"], 2016],
          ["Jaago", ["lifafa"], 2021],
          ["Kun Faya Kun", ["rahman"], 2011],
          ["Ae Dil Hai Mushkil", ["arijit", "pritam"], 2016],
          ["Teri Mitti", ["arijit"], 2019],
          ...HITS.slice(0, 2),
        ],
      },
      {
        title: "Late Night Drive",
        description: "",
        tracks: [
          ["Motion Sickness", ["phoebe"], 2017],
          ["Holocene", ["boniver"], 2011],
          ["Raabta", ["arijit", "pritam"], 2012],
          ["Shayad", ["arijit", "pritam"], 2020],
          ["With You", ["apdhillon"], 2023],
        ],
      },
    ],
  },
  {
    slug: "aarav",
    name: "Aarav",
    bio: "Punjabi bangers by day, Pritam ballads by night.",
    city: "Delhi",
    playlists: [
      {
        title: "Desi Hits",
        description: "Party starter.",
        tracks: [
          ["Excuses", ["apdhillon"], 2020],
          ["Brown Munde", ["apdhillon"], 2020],
          ["With You", ["apdhillon"], 2023],
          ["Lover", ["diljit"], 2021],
          ["G.O.A.T.", ["diljit"], 2020],
          ["Born To Shine", ["diljit"], 2020],
          ["Kesariya", ["arijit", "pritam"], 2022],
          ["Raabta", ["arijit", "pritam"], 2012],
          ["Tum Hi Ho", ["arijit"], 2013],
          ["Teri Mitti", ["arijit"], 2019],
          ["Ghar More Pardesiya", ["shreya"], 2019],
          ...HITS,
        ],
      },
    ],
  },
  {
    slug: "maya",
    name: "Maya",
    bio: "Sad songs, good coffee, better company.",
    city: "Portland",
    playlists: [
      {
        title: "Soft Indie Mornings",
        description: "Gentle 2010s indie.",
        tracks: [
          ["Motion Sickness", ["phoebe"], 2017],
          ["Kyoto", ["phoebe"], 2020],
          ["Garden Song", ["phoebe"], 2020],
          ["Holocene", ["boniver"], 2011],
          ["Skinny Love", ["boniver"], 2008],
          ["Nobody", ["mitski"], 2018],
          ["Washing Machine Heart", ["mitski"], 2018],
          ["Bloodbuzz Ohio", ["national"], 2010],
          ["I Need My Girl", ["national"], 2013],
          ["Kasoor", ["kuhad"], 2020],
          ["Do I Wanna Know?", ["arctic"], 2013],
          ...HITS.slice(0, 1),
        ],
      },
    ],
  },
  {
    slug: "leo",
    name: "Leo",
    bio: "Guitar music isn't dead, I checked.",
    city: "Manchester",
    playlists: [
      {
        title: "Indie Rock Forever",
        description: "",
        tracks: [
          ["Do I Wanna Know?", ["arctic"], 2013],
          ["505", ["arctic"], 2007],
          ["R U Mine?", ["arctic"], 2012],
          ["Last Nite", ["strokes"], 2001],
          ["Reptilia", ["strokes"], 2003],
          ["The Less I Know the Better", ["tame"], 2015],
          ["Let It Happen", ["tame"], 2015],
          ["Nobody", ["mitski"], 2018],
          ["Bloodbuzz Ohio", ["national"], 2010],
          ["Holocene", ["boniver"], 2011],
          ...HITS.slice(1, 3),
        ],
      },
    ],
  },
  {
    slug: "sofia",
    name: "Sofía",
    bio: "Si no se baila, no es música.",
    city: "Madrid",
    playlists: [
      {
        title: "Perreo y Más",
        description: "Reggaeton and Latin pop.",
        tracks: [
          ["Tití Me Preguntó", ["badbunny"], 2022],
          ["Me Porto Bonito", ["badbunny"], 2022],
          ["Dákiti", ["badbunny"], 2020],
          ["Malamente", ["rosalia"], 2018],
          ["Despechá", ["rosalia"], 2022],
          ["Mi Gente", ["balvin"], 2017],
          ["Ginza", ["balvin"], 2015],
          ["Provenza", ["karolg"], 2022],
          ["Bichota", ["karolg"], 2020],
          ["Con Altura", ["rosalia", "balvin"], 2019],
          ...HITS,
        ],
      },
    ],
  },
  {
    slug: "kenji",
    name: "Kenji",
    bio: "Producer. Will talk synths for hours.",
    city: "Tokyo",
    playlists: [
      {
        title: "Deep Focus Electronic",
        description: "",
        tracks: [
          ["Around the World", ["daftpunk"], 1997],
          ["Digital Love", ["daftpunk"], 2001],
          ["Instant Crush", ["daftpunk"], 2013],
          ["D.A.N.C.E.", ["justice"], 2007],
          ["Genesis", ["justice"], 2007],
          ["Marea (we've lost dancing)", ["fredagain"], 2021],
          ["Delilah (pull me out of this)", ["fredagain"], 2022],
          ["Kerala", ["bonobo"], 2017],
          ["Cirrus", ["bonobo"], 2013],
          ["Jaago", ["lifafa"], 2021],
          ["Let It Happen", ["tame"], 2015],
          ...HITS.slice(0, 1),
        ],
      },
    ],
  },
  {
    slug: "zara",
    name: "Zara",
    bio: "R&B girl in a pop world.",
    city: "London",
    playlists: [
      {
        title: "Slow Jams",
        description: "Neo soul and R&B.",
        tracks: [
          ["Good Days", ["sza"], 2020],
          ["Kill Bill", ["sza"], 2022],
          ["Snooze", ["sza"], 2022],
          ["Thinkin Bout You", ["frank"], 2012],
          ["Pink + White", ["frank"], 2016],
          ["Nights", ["frank"], 2016],
          ["Best Part", ["caesar", "her"], 2017],
          ["Get You", ["caesar"], 2016],
          ["Focus", ["her"], 2016],
          ["See You Again", ["tyler"], 2017],
          ...HITS.slice(0, 2),
        ],
      },
    ],
  },
  {
    slug: "marcus",
    name: "Marcus",
    bio: "Bars over everything.",
    city: "Atlanta",
    playlists: [
      {
        title: "Certified Bars",
        description: "",
        tracks: [
          ["HUMBLE.", ["kendrick"], 2017],
          ["Alright", ["kendrick"], 2015],
          ["Money Trees", ["kendrick"], 2012],
          ["No Role Modelz", ["cole"], 2014],
          ["Middle Child", ["cole"], 2019],
          ["EARFQUAKE", ["tyler"], 2019],
          ["See You Again", ["tyler"], 2017],
          ["Nights", ["frank"], 2016],
          ["Pink + White", ["frank"], 2016],
          ["Good Days", ["sza"], 2020],
          ...HITS.slice(0, 1),
        ],
      },
    ],
  },
  {
    slug: "elena",
    name: "Elena",
    bio: "Vinyl collector. Born in the wrong decade.",
    city: "Lisbon",
    playlists: [
      {
        title: "Classic Rock Vinyl",
        description: "The 70s and 80s, unskippable.",
        tracks: [
          ["Dreams", ["fleetwood"], 1977],
          ["The Chain", ["fleetwood"], 1977],
          ["Everywhere", ["fleetwood"], 1987],
          ["Bohemian Rhapsody", ["queen"], 1975],
          ["Don't Stop Me Now", ["queen"], 1978],
          ["Stairway to Heaven", ["zeppelin"], 1971],
          ["Kashmir", ["zeppelin"], 1975],
          ["Wish You Were Here", ["floyd"], 1975],
          ["Comfortably Numb", ["floyd"], 1979],
          ["Around the World", ["daftpunk"], 1997],
          ...HITS.slice(2, 3),
        ],
      },
    ],
  },
  {
    slug: "noah",
    name: "Noah",
    bio: "Pop girlies unite (I'm the pop girly).",
    city: null,
    playlists: [
      {
        title: "Main Character Energy",
        description: "",
        tracks: [
          ["Anti-Hero", ["taylor"], 2022],
          ["Cruel Summer", ["taylor"], 2019],
          ["Style", ["taylor"], 2014],
          ["As It Was", ["harry"], 2022],
          ["Watermelon Sugar", ["harry"], 2019],
          ["Save Your Tears", ["weeknd"], 2020],
          ["Don't Start Now", ["dua"], 2019],
          ["Kill Bill", ["sza"], 2022],
          ["Motion Sickness", ["phoebe"], 2017],
          ...HITS,
        ],
      },
    ],
  },
];

