// All titles, studios and people are invented for this demo.
const T = (id, title, type, year, rating, runtime, genres, h1, h2, shape, desc, cast, extra = {}) => ({
  id, title, type, year, rating, runtime, genres, h1, h2, shape, desc, cast, ...extra,
});

export const CATALOG = [
  T(1, "Midnight Ferry to Sainthia", "Series", 2026, "U/A 16+", "1 Season", ["Thriller", "Drama"], 262, 330, "circle", "A night ferry, nine strangers and one missing ticket. By dawn, someone on board will not reach the far bank.", ["Ritwika Sen", "Arnab Dutta", "Meera Pal"], { eps: 8, match: 97 }),
  T(2, "Monsoon Protocol", "Series", 2025, "U/A 13+", "2 Seasons", ["Sci-Fi", "Thriller"], 190, 240, "rings", "When the rains refuse to stop, a weather engineer in Kolkata finds the pattern is not natural.", ["Dev Ghosh", "Anita Rao", "Sohom Roy"], { eps: 10, match: 94 }),
  T(3, "Tea Garden Ghosts", "Film", 2026, "U/A 16+", "1h 48m", ["Thriller", "Drama"], 140, 200, "stripes", "Three sisters inherit a Darjeeling estate and a staff that never leaves the grounds.", ["Paromita Das", "Kabir Lahiri"], { match: 92 }),
  T(4, "Lal Chai, Kora Chai", "Series", 2025, "U", "3 Seasons", ["Comedy"], 20, 45, "circle", "A roadside tea stall in Siliguri becomes the busiest news desk in North Bengal.", ["Biplab Mondal", "Sneha Karmakar"], { eps: 12, match: 96 }),
  T(5, "The Last Local to Howrah", "Film", 2024, "U/A 13+", "2h 04m", ["Drama"], 20, 330, "stripes", "One train, one hour, and the conversation two old friends avoided for thirty years.", ["Ashim Basu", "Rupa Chanda"], { match: 90 }),
  T(6, "Kernel Panic", "Series", 2026, "U/A 16+", "1 Season", ["Sci-Fi", "Comedy"], 160, 215, "grid", "A four-person startup discovers their app has started writing its own release notes.", ["Isha Verma", "Tanmay Gill", "Zoya Khan"], { eps: 8, match: 93 }),
  T(7, "Himal", "Documentary", 2025, "U", "1h 32m", ["Documentary"], 195, 215, "peaks", "A year with the porters, pilots and priests who keep the high passes open.", ["Narrated by Tashi Lama"], { match: 88 }),
  T(8, "Neel Nirjan", "Film", 2026, "U/A 13+", "2h 11m", ["Drama", "Romance"], 225, 280, "circle", "A retired ship's radio operator receives a message meant for someone else, and answers it.", ["Subho Chatterjee", "Ila Nandi"], { match: 95 }),
  T(9, "Garage Band Gharana", "Series", 2025, "U", "2 Seasons", ["Comedy", "Drama"], 40, 10, "stripes", "Classical vocalists and a punk drummer share one rehearsal room in College Street.", ["Rudra Sinha", "Mitali Bose"], { eps: 9, match: 91 }),
  T(10, "Depth Charge", "Film", 2026, "A", "1h 55m", ["Thriller"], 205, 190, "rings", "A sonar technician hears something in the Bay of Bengal that does not appear on any chart.", ["Kunal Mehra", "Debjani Roy"], { match: 89 }),
  T(11, "Sundarban Files", "Documentary", 2024, "U", "6 Episodes", ["Documentary"], 150, 180, "peaks", "Honey collectors, tiger trackers and a delta that moves a little every year.", ["Narrated by Gargi Bose"], { eps: 6, match: 87 }),
  T(12, "Paper Moon Café", "Film", 2025, "U", "1h 41m", ["Romance", "Comedy"], 330, 20, "circle", "A failing café, a stubborn food critic and the best coffee neither of them can admit to liking.", ["Ananya Roy", "Veer Malhotra"], { match: 92 }),
  T(13, "Zero Hour Heist", "Film", 2025, "U/A 16+", "2h 02m", ["Thriller"], 355, 15, "grid", "Six thieves, one vault and a power cut that lasts exactly nine minutes.", ["Rohan Kapoor", "Lata Menon"], { match: 90 }),
  T(14, "The Cartographer's Daughter", "Series", 2025, "U/A 13+", "1 Season", ["Drama", "Sci-Fi"], 35, 280, "rings", "A girl inherits her father's maps. Every one of them shows a place that does not exist yet.", ["Mira Sen", "Joy Banerjee"], { eps: 8, match: 94 }),
  T(15, "Boro Bou Bhoot", "Series", 2026, "U/A 13+", "1 Season", ["Comedy"], 300, 340, "stripes", "A haunted joint family where the ghost is the only one who pays rent on time.", ["Chandrima Dey", "Pinaki Saha"], { eps: 8, match: 90 }),
  T(16, "Grid Zero", "Series", 2026, "U/A 16+", "1 Season", ["Sci-Fi", "Thriller"], 175, 140, "grid", "A statewide blackout. A city that keeps running anyway. Someone is feeding it power.", ["Nikhil Rao", "Sarita Joshi"], { eps: 7, match: 93 }),
  T(17, "Ekla Cholo", "Film", 2024, "U", "1h 38m", ["Drama", "Documentary"], 50, 25, "peaks", "A solo cyclist crosses Bengal in nineteen days and meets everyone who needs a flat fixed.", ["Samar Mitra"], { match: 86 }),
  T(18, "Second Innings", "Film", 2025, "U", "2h 07m", ["Drama", "Comedy"], 115, 165, "circle", "A retired cricket umpire coaches the worst under-14 team in Barasat.", ["Dhruv Sengupta", "Lopa Mukherjee"], { match: 91 }),
  T(19, "Red Line Radio", "Series", 2024, "U/A 16+", "2 Seasons", ["Thriller", "Drama"], 5, 345, "rings", "A late-night radio host on the metro line starts hearing callers who die before the show ends.", ["Tanvir Ali", "Reema Sen"], { eps: 8, match: 92 }),
  T(20, "Aamar Shohor", "Documentary", 2026, "U", "1h 26m", ["Documentary"], 28, 330, "stripes", "Twenty-four hours of Kolkata filmed from the rooftops, one frame per minute of the day.", ["Directed by Pallabi Guha"], { match: 85 }),
  T(21, "Love, Latency", "Series", 2026, "U/A 13+", "1 Season", ["Romance", "Comedy"], 300, 260, "grid", "Two engineers on different continents fall for each other over a very slow video call.", ["Aditi Rao", "Soumik Das"], { eps: 8, match: 89 }),
  T(22, "Sunday Biryani Club", "Series", 2025, "U", "2 Seasons", ["Comedy", "Drama"], 25, 8, "circle", "Five neighbours, one pot and a weekly vote on who has to confess something.", ["Farida Begum", "Hari Prasad"], { eps: 10, match: 94 }),
  T(23, "Static", "Film", 2026, "A", "1h 44m", ["Sci-Fi", "Thriller"], 215, 255, "rings", "A lighthouse keeper receives television broadcasts from a year that has not happened.", ["Pranav Iyer"], { match: 88 }),
  T(24, "Rongin Rastay", "Film", 2025, "U", "1h 52m", ["Romance"], 335, 50, "stripes", "Holi, a lost phone and an auto driver who insists on returning it in person.", ["Ritu Sarkar", "Imran Sheikh"], { match: 90 }),
];

export const BY_ID = Object.fromEntries(CATALOG.map((t) => [t.id, t]));
export const HERO_IDS = [1, 2, 8, 14];
export const TOP10 = [4, 1, 22, 2, 6, 8, 14, 16, 3, 9];
export const SEED_PROGRESS = { 5: 0.62, 10: 0.28, 19: 0.8, 6: 0.12 };
export const GENRES = ["Thriller", "Comedy", "Sci-Fi", "Drama", "Romance", "Documentary"];
export const EP_NAMES = [
  "Pilot", "The Long Way Round", "Signal Loss", "What the River Knows", "Open Secrets", "Second Draft",
  "Last Light", "Home Ground", "The Reckoning", "After Hours", "Fine Print", "Full Circle",
];
