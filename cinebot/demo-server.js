// Stands in for CineBot's FastAPI server so the app runs on a static page.
// Real: the interface, room states, vote privacy and the ranking (ported from ranking.py).
// Simulated: the Groq LLM (a small hand-written catalog picks movies) and TMDB lookups. Movie details are saved from TMDB.
const demoStore = (() => { const m = {}; return {
  getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: (k) => { delete m[k]; } }; })();

{
const say = (kind, text, file) => { if (parent !== window) parent.postMessage({ from: "cinebot", kind, text, file }, "*"); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Real details saved from TMDB (streaming data by JustWatch), US, December 2026. Same order as CATALOG.
// rating | trailer | Stream or Rent | services
const DETAILS = `
7.8|qOg3AoRc4nI|S|fuboTV,Lionsgate+ Amazon Channel
6.8|qmxMAdV6s4U|S|HBO Max Amazon Channel,Cinemax Amazon Channel,Cinemax Apple TV channel
7.4|jGGptGEAo2U|S|fuboTV,Paramount Plus Premium,Paramount+ Amazon Channel,Paramount+ Roku Premium Channel
7.5|n3epi9hPbqQ|S|HBO Max,fuboTV,Philo,YouTube TV
6.7|ti46sNeNkBU|S|Kanopy,Hoopla
7.1|GQR5zsLHbYw|S|Apple TV
7.2|KEXdWfsKZ1k|S|Kanopy,Hoopla,Pluto TV,Tubi TV
6.3|Q00qh7Ab6Mk|S|Hulu,fuboTV,YouTube TV
7.3|CpBLtXduh_k|S|Hulu
7.0|ZQ-YX-5bAs0|S|HBO Max
7.9|7OIFdWk83no|S|Netflix
7.9|Zfy4rGzZDes|R|Plex,Google Play Movies,YouTube,Amazon Video
7.9|TxT30uAoSHA|S|HBO Max,Starz Apple TV channel
7.0|8RBNHdG35WY|R|Apple TV Store,Google Play Movies,YouTube,Amazon Video
7.1|KdzWQT0wLCY|S|fuboTV,Paramount Plus Premium,Paramount Plus Essential,Paramount+ Amazon Channel
7.5|07Um1PY_P4o|S|HBO Max
8.1|Tbr_L9Gap_M|S|Disney Plus
7.7|8IdMPpKMdcc|S|Disney Plus
8.2|Rvr68u6k5sI|S|Disney Plus
7.6|LKFuXETZUsI|S|fuboTV,Disney Plus
8.4|tg52up16eq0|S|Netflix
7.6|7W1m5ER3I1Y|S|Paramount Plus Premium,Paramount Plus Essential,Paramount+ Amazon Channel,Paramount+ Roku Premium Channel
7.8|ne6p6MfLBxc|R|Spectrum On Demand,Amazon Video,Apple TV Store,Google Play Movies
7.7|ltpgBg-duQE|S|Hulu,Philo,AMC Plus Apple TV channel,AMC+ Amazon Channel
7.6|_ADlbEQG_VA|S|fuboTV,Philo,AMC,Sony Pictures Core Amazon Channel
7.3|JWNBROLN8Oc|S|fuboTV,Paramount Plus Premium,Paramount Plus Essential,AMC Plus Apple TV channel
7.0|noAtmtxgJYw|S|Amazon Prime Video,Lionsgate+ Amazon Channel,Amazon MX Player
8.0|G1jG8HUY4zI|S|Hulu
7.6|gsB70ZRY-hI|S|YouTube TV
7.4|rqEnM25BsNQ|S|fuboTV,MGM+ Amazon Channel,Paramount Plus Premium,Paramount Plus Essential
7.6|MonFNCgK4WE|S|ViX Premium Amazon Channel,VIX
7.7|kA244xewjcI|S|Kanopy,Hoopla,Plex,The Roku Channel
`.trim().split("\n").map((line) => line.split("|"));
const LOGOS = {
  "fuboTV": "7jEI6TaNr6V9jZrd19NFnxQAGUt",
  "Lionsgate+ Amazon Channel": "hSrJzi0npZvTlE1u4b9Xg0tYoV",
  "HBO Max Amazon Channel": "m7cewZTFp8XPc8srBKeEwdnOQCv",
  "Cinemax Amazon Channel": "m0MUtCbanDjAOwTqLj3xonDmMlQ",
  "Cinemax Apple TV channel": "4kMkJr0eONe6VkYwRofX2A7xoRt",
  "Paramount Plus Premium": "g4Y6n2mUMQbkhEVvZwMKBLLRRTU",
  "Paramount+ Amazon Channel": "lWi7AEUEPDkLKcUatGUPRGCZlv3",
  "Paramount+ Roku Premium Channel": "bpsMryhgMJJ4OZuLoPc3jEKZvte",
  "HBO Max": "726xnvmkuvv7jkz1byAdffROEX4",
  "Philo": "ayl159JbbPi1VccsaNeLxkKTCgv",
  "YouTube TV": "8IZzPSbNeBX72X5Jb3iRUVbSnK7",
  "Kanopy": "tz5X8LglTKvLbpnCYU15b3IybRY",
  "Hoopla": "qlHxyyvtFt5M101P1ELnVUI6IGR",
  "Apple TV": "aeDW7YrusPzEnc2KJIptzfdxR4F",
  "Pluto TV": "7tzScXyBQRd9wasxm7Qk3MRDZ6J",
  "Tubi TV": "ixAeKfzAiL6N0ksQ7SlDHNZ1OuT",
  "Hulu": "liS0wrb71JJQaA3aAx1CqdXl04v",
  "Netflix": "gkBLKY6aHLKHmlyUlZW21l6hW4X",
  "Plex": "c9uUCqNjgwqgv9K6NlwDpmDQSjg",
  "Google Play Movies": "qk0A1yXeGlXiQlHuwmVBWg3Zr3x",
  "YouTube": "azVokk6IrHkDzb0HdxP8Hv2UdRL",
  "Amazon Video": "yWBzCH5EICpJ10dOl5iyg6uEthy",
  "Starz Apple TV channel": "zAjOzl4gvqUsOsA6CbhihLb3HwM",
  "Apple TV Store": "r2TvTKOnkn3zNco2GsmR1IcvUdK",
  "Paramount Plus Essential": "uNV1s3S8ygxzuj7H2VJas8ioeXV",
  "Disney Plus": "iLCmLLMD70OxdD9URgc9pHUpwV",
  "Spectrum On Demand": "gpijFQEkC53P6LWgZNvSPi0jX2P",
  "AMC Plus Apple TV channel": "8H46gJcDHVxOuomEtcuRNeW4xcM",
  "AMC+ Amazon Channel": "eDAFdmOuhx8gjW6NUcmoZqDsv3H",
  "AMC": "sxtPQ1R3rdToGZW2ioi0WS8HsfH",
  "Sony Pictures Core Amazon Channel": "uLHUS2EcpRZnPt14xSb7PjIj7oN",
  "Amazon Prime Video": "hZcSuXWwGHuXFqlxbDa4Vg4ry3S",
  "Amazon MX Player": "uJkQsecNO1GuxGGpoDCX0TJNroq",
  "MGM+ Amazon Channel": "8QQtE9qpTIBxTYdvKRcwHOYfklo",
  "ViX Premium Amazon Channel": "fjP1h6WJhOK3Te2J6VkXuJEjrs7",
  "VIX": "oaXs0EmYVOYYgNoWHjstC5ciysz",
  "The Roku Channel": "iS5etKRskm6MU7gZ5T4MEiler0g"
};
const details = ([rating, trailer, how, names]) => ({ rating: +rating, trailer: `https://www.youtube.com/watch?v=${trailer}`,
  watch: { how: how === "S" ? "Stream" : "Rent or buy", region: "US",
    services: names.split(",").map((name) => ({ name, logo: `https://image.tmdb.org/t/p/w92/${LOGOS[name]}.png` })) } });

// title, year, genre, minutes, tags, reason, TMDB poster
const CATALOG = [
  ["Knives Out", 2019, "Mystery comedy", 130, "mystery funny clever twist", "A sharp whodunit that stays funny while it keeps you guessing.", "pThyQovXQrw2m0s9x82twj48Jq4"],
  ["Game Night", 2018, "Action comedy", 100, "funny action fast mystery crime", "A couples' game night turns into a real crime, and the jokes never let up.", "85R8LMyn9f2Lev2YPBF8Nughrkv"],
  ["Baby Driver", 2017, "Action crime", 113, "action heist fast music crime", "A getaway driver times every chase to his playlist.", "tYzFuYXmT8LOYASlFCkaPiAFAl0"],
  ["Ocean's Eleven", 2001, "Heist", 116, "heist funny clever crime classic", "A slick casino heist with a cast that is clearly having fun.", "hQQCdZrsHtZyR6NbKH2YyCqd2fR"],
  ["Logan Lucky", 2017, "Heist comedy", 118, "heist funny clever crime", "An unlikely crew robs a speedway, and it is smarter than it looks.", "mQrhrBaaHvRfBQq0Px3HtVbH9iE"],
  ["The Nice Guys", 2016, "Action comedy", 116, "funny action mystery crime", "Two mismatched detectives stumble through a 1970s mystery.", "clq4So9spa9cXk3MZy2iMdqkxP2"],
  ["Clue", 1985, "Mystery comedy", 94, "mystery funny classic short clever twist", "Six suspects, one mansion and nonstop one-liners.", "aRxbYOYHS8T73nzR8hsLousoplR"],
  ["See How They Run", 2022, "Mystery comedy", 98, "mystery funny short recent clever", "A light murder mystery set backstage in 1950s London.", "r3rpSAi2yukZwr9H2km0WKGODWo"],
  ["Palm Springs", 2020, "Romantic comedy", 90, "romance funny scifi short", "Two wedding guests get stuck in the same day, and it is sweet as well as silly.", "gnAfqiV7yO3Jq9IntTmwkcaICqc"],
  ["Crazy Rich Asians", 2018, "Romantic comedy", 120, "romance funny family", "A big, glossy romance with family drama and great food.", "1XxL4LJ5WHdrcYcihEZUCgNCpAW"],
  ["About Time", 2013, "Romance", 123, "romance funny cozy family scifi sad", "A gentle time-travel love story that is really about family.", "ls6zswrOZVhCXQBh96DlbnLBajM"],
  ["La La Land", 2016, "Musical romance", 128, "musical romance music sad", "A bittersweet love story with songs that stay with you.", "uDO8zWDhfWwoFdKS4fzkUJt0Rf0"],
  ["Sing Street", 2016, "Musical comedy", 106, "musical music romance funny feelgood", "A teenager starts a band to impress a girl in 1980s Dublin.", "sUWpVlrvzU2SJbnVZqIeKulPKwk"],
  ["Mamma Mia!", 2008, "Musical comedy", 108, "musical romance funny feelgood music", "ABBA songs, a Greek island and zero worries.", "k6sGwcBczczqijXY4yKrkLgkygI"],
  ["School of Rock", 2003, "Comedy", 109, "funny music feelgood family classic", "A fake substitute teacher turns his class into a rock band.", "zXLXaepIBvFVLU25DH3wv4IPSbe"],
  ["Paddington 2", 2017, "Family comedy", 103, "funny cozy family feelgood", "The kindest bear in London clears his name, with a surprisingly good chase.", "1OJ9vkD5xPt3skC6KguyXAgagRZ"],
  ["WALL·E", 2008, "Animated sci-fi", 98, "scifi cozy animated romance family short", "A lonely little robot finds love, almost without words.", "hbhFnRzzg6ZDmm8YAmxBnQpQIPh"],
  ["Big Hero 6", 2014, "Animated sci-fi", 102, "scifi cozy animated family action funny", "A boy and a huggable robot, equal parts warm and exciting.", "2mxS4wUimwlLmI1xp6QW6NSU361"],
  ["Coco", 2017, "Animated musical", 105, "animated music family musical sad feelgood", "A colorful trip through the Land of the Dead that earns its tears.", "6Ryitt95xrO8KXuqRGm1fUuNwqF"],
  ["Moana", 2016, "Animated musical", 107, "animated musical family feelgood music", "An ocean adventure with a hero worth cheering for.", "m5MDZOIFEFlxGiLuAzWzFSsWcye"],
  ["Spider-Man: Into the Spider-Verse", 2018, "Animated action", 117, "animated action funny fast scifi", "A new kind of superhero movie that moves like a comic book.", "iiZZdoQBEYBv6id8su7ImL0oCbD"],
  ["Arrival", 2016, "Sci-fi drama", 116, "scifi thoughtful slow sad", "A linguist tries to talk to visitors from space. Quiet, smart and moving.", "pEzNVQfdzYDzVK0XqxERIw2x2se"],
  ["Her", 2013, "Sci-fi romance", 126, "scifi romance slow sad thoughtful", "A lonely writer falls for his operating system.", "eCOtqtfvn7mxGl6nfmq4b1exJRc"],
  ["The Princess Bride", 1987, "Fantasy comedy", 98, "funny romance cozy classic feelgood family short", "Swordfights, true love and endlessly quotable jokes.", "2FC9L9MrjBoGHYjYZjdWQdopVYb"],
  ["Groundhog Day", 1993, "Comedy", 101, "funny romance classic feelgood scifi", "The original time loop, still one of the warmest comedies.", "gCgt1WARPZaXnq523ySQEUKinCs"],
  ["Airplane!", 1980, "Comedy", 88, "funny classic short", "More jokes per minute than almost anything else.", "7Q3efxd3AF1vQjlSxnlerSA7RzN"],
  ["Booksmart", 2019, "Comedy", 102, "funny feelgood", "Two overachievers try to fit four years of fun into one night.", "2aSxRDmisJP90H3S0aocyuQIe4z"],
  ["The Grand Budapest Hotel", 2014, "Comedy", 99, "funny clever crime short mystery", "A hotel concierge, a stolen painting and a very stylish chase.", "eWdyYQreja6JGCzqHWXpWHDrrPo"],
  ["Get Out", 2017, "Horror thriller", 104, "horror scary mystery twist thoughtful", "A weekend with the parents that gets more unsettling by the minute.", "tFXcEccSQMf3lfhfXKSU9iRBpa3"],
  ["A Quiet Place", 2018, "Horror", 90, "horror scary short", "A family survives by staying silent. Bring something to hold.", "nAU74GmpUk7t5iklEp3bufwDq4n"],
  ["Mad Max: Fury Road", 2015, "Action", 120, "action fast scifi", "One long, astonishing chase across the desert.", "ulcAi4dKpAjHwYGS08vNyx9H6I9"],
  ["Past Lives", 2023, "Romantic drama", 105, "romance slow sad thoughtful recent", "Childhood sweethearts meet again, decades later.", "k3waqVXSnvCZWfJYNtdamTgTtTA"],
].map(([title, year, genre, runtime, tags, reason, poster], i) => ({ title, year, genre, runtime, tags: tags.split(" "), reason,
  poster: `https://image.tmdb.org/t/p/w500/${poster}.jpg`, ...details(DETAILS[i]) }));

const WORDS = {
  funny: "funny|comed|laugh|silly|light|joke", scifi: "sci-?fi|science fiction|space|robot|future|alien", horror: "horror|scary|gore|slasher|creepy",
  romance: "romanc|romantic|rom-?com|love story|date night|la la land", mystery: "myster|whodunit|detective|knives out|agatha|murder", heist: "heist|robbery|ocean'?s",
  action: "action|chase|explos|baby driver|superhero|mad max", musical: "musical|songs?\\b|singing|la la land", cozy: "cozy|cosy|comfort|warm|gentle|rainy", clever: "clever|smart|knives out",
  slow: "slow", sad: "\\bsad\\b|cry|tear|heartbreak", animated: "animat|pixar|cartoon", family: "family|kids", feelgood: "feel.?good|happy|uplift|cheer",
  thoughtful: "thought|deep|moving", classic: "classic|old\\b|80s|90s", fast: "fast", crime: "crime|gangster", twist: "twist", music: "music\\b|band\\b",
};
// Reads "funny, under two hours, no horror" into wants, dealbreakers and a time limit.
function readTaste(text) {
  const t = { want: new Set(), avoid: new Set(), max: Infinity, from: 0 };
  let no = false;
  text.toLowerCase().split(/([.,;!?]|\bbut\b)/).forEach((part) => {
    if (/^[.;!?]$|^but$/.test(part)) { no = false; return; }
    if (/\b(no|not|without|nothing|hate|avoid|never|don'?t)\b/.test(part)) no = true;
    const negative = /\b(no|not|without|nothing|hate|avoid|never|don'?t)\b([^]*)/.exec(part);
    for (const tag in WORDS) {
      const hit = new RegExp(WORDS[tag]).exec(part);
      if (hit) ((no && (!negative || hit.index > negative.index)) ? t.avoid : t.want).add(tag);
    }
    const minutes = /(under|over|less than|below|max|than)\D{0,14}(\d+)\s*min/.exec(part);
    const hours = /(under|over|less than|below|max|than)\D{0,14}?(\d(?:\.5)?|one|two|three)\s*h/.exec(part);
    if (minutes) t.max = +minutes[2];
    else if (hours) t.max = ({ one: 1, two: 2, three: 3 }[hours[2]] || +hours[2]) * 60;
    if (/\b(recent|new|newer|newest|latest|modern)\b/.test(part)) t.from = 2017;
  });
  t.avoid.forEach((x) => t.want.delete(x));
  if (t.avoid.has("horror")) t.avoid.add("scary");
  return t;
}
const breaks = (m, t) => m.runtime > t.max || m.year < t.from || m.tags.some((x) => t.avoid.has(x));
const match = (m, t) => m.tags.filter((x) => t.want.has(x)).length;
const clean = ({ tags, ...m }) => m;

/* ── ranking.py, ported line for line ─────────────────────────── */
const LOWEST_WEIGHT = 0.6;
function rank(ballots) {
  return ballots[0].map((_, movie) => {
    const votes = ballots.map((b) => b[movie]);
    const average = votes.reduce((a, b) => a + b, 0) / votes.length;
    const exact = LOWEST_WEIGHT * Math.min(...votes) + (1 - LOWEST_WEIGHT) * average;
    const count = (v) => votes.filter((x) => x === v).length;
    return { movie, exact, score: Math.round((exact / 2) * 100), loves: count(2), fine: count(1), noes: count(0) };
  }).sort((a, b) => b.exact - a.exact).map(({ exact, ...r }) => r);
}

/* ── Just me: chat ────────────────────────────────────────────── */
let history = "", liked = {}, seen = new Set();
function chat(message) {
  history += ". " + message;
  const t = readTaste(history), now = readTaste(message);
  const like = CATALOG.find((m) => message.toLowerCase().includes(m.title.toLowerCase()));
  if (like) { like.tags.forEach((x) => !t.avoid.has(x) && t.want.add(x)); seen.add(like.title); }
  if (!t.want.size && t.max === Infinity && !t.from) return { reply: "Tell me a genre, a mood or a time limit and I'll find three. This demo knows a small set of movies; the full app asks a language model.", movies: [] };
  const taste = (m) => Object.entries(liked).reduce((s, [title, yes]) => {
    const other = CATALOG.find((x) => x.title === title); if (!other) return s;
    return s + (yes ? 0.35 : -0.35) * other.tags.filter((x) => m.tags.includes(x)).length; }, 0);
  const picks = CATALOG.filter((m) => !seen.has(m.title) && !breaks(m, t))
    .map((m) => ({ m, s: match(m, t) + match(m, now) + taste(m) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 3).map((x) => x.m);
  if (!picks.length) return { reply: "I've run out of matches in this demo's small catalog. Try another mood, or start a new chat.", movies: [] };
  picks.forEach((m) => seen.add(m.title));
  const kept = [t.max < Infinity && `under ${t.max} minutes`, t.avoid.size && `no ${[...t.avoid].filter((x) => x !== "scary").join(" or ")}`].filter(Boolean);
  return { reply: `Here ${picks.length === 1 ? "is one" : "are " + picks.length} to try${kept.length ? ", keeping it " + kept.join(" and ") : ""}. Rate them and I'll adjust.`, movies: picks.map(clean) };
}

/* ── Movie Night: rooms.py ────────────────────────────────────── */
const DEMO_FRIENDS = {
  Maya: "Loves romances and musicals like La La Land. No horror or gore.",
  Leo: "Loves heists and fast, funny action like Baby Driver. No slow dramas or anything over two hours.",
};
let room = null, live = null;
const view = () => {
  const total = room.movies.length;
  const v = { code: room.code, status: room.status, movies: room.movies, is_host: true, my_votes: room.members[0].votes,
    members: room.members.map((m) => ({ name: m.name, is_host: !m.demo, is_demo: !!m.demo, finished: total > 0 && Object.keys(m.votes).length === total,
      ...(m.demo ? { taste: m.taste, ...(room.status === "done" ? { votes: m.votes } : {}) } : {}) })) };
  if (room.status === "done") v.results = rank(room.members.map((m) => room.movies.map((_, i) => m.votes[i])));
  return v;
};
function push(note) {
  if (!live || !room) return;
  if (note) say("ws", note, "rooms.py");
  const data = JSON.stringify(view()); const to = live;
  setTimeout(() => to === live && to.dispatchEvent(new MessageEvent("message", { data })), 30);
}
const predict = (m, t) => (breaks(m, t) ? 0 : match(m, t) >= 1 ? 2 : m.tags.some((x) => ["thoughtful", "sad", "slow"].includes(x)) ? 0 : 1);
function shortlist(members) {
  const tastes = members.map((m) => readTaste(m.taste)), [mine, maya, leo] = tastes;
  const pool = CATALOG.filter((m) => !breaks(m, mine) || (mine.max < 128 && m.title === "La La Land" && !m.tags.some((x) => mine.avoid.has(x))));
  const best = (score, n, out) => pool.filter((m) => !out.includes(m)).map((m) => ({ m, s: score(m) + Math.random() * 0.6 })).sort((a, b) => b.s - a.s).slice(0, n).forEach((x) => out.push(x.m));
  const out = [];
  best((m) => match(m, leo) - (breaks(m, leo) ? 9 : 0), 1, out);
  best((m) => match(m, maya) * 2 - (breaks(m, maya) ? 9 : 0) - match(m, leo), 1, out);
  best((m) => 2 * match(m, mine), 1, out);
  best((m) => tastes.reduce((s, t) => s + Math.min(match(m, t), 1) * 2 - (breaks(m, t) ? 3 : 0), 0), 3, out);
  return { movies: out.map(clean), votes: out.map((m) => ({ Maya: predict(m, maya), Leo: predict(m, leo) })) };
}
async function vote(member, movie, value) {
  const here = room; member.votes[movie] = value;
  const done = here.members.every((m) => Object.keys(m.votes).length === here.movies.length);
  if (done) here.status = "done";
  if (done) { say("db", "Every ballot is in. Room moves from voting to done", "database.py"); say("rank", "Score = 0.6 × lowest vote + 0.4 × average", "ranking.py"); }
  push(done ? "Send the result to every screen" : null);
}
async function friend(member, votes, here) {
  for (let i = 0; i < votes.length; i++) {
    await wait(700 + Math.random() * 1100);
    if (room !== here || here.status !== "voting") return;
    say("vote", `${member.name} voted on movie ${i + 1}. Hidden from the others`, "rooms.py");
    vote(member, i, votes[i]);
  }
}

/* ── The endpoints the page calls ─────────────────────────────── */
async function handle(method, path, body) {
  if (path === "/chat") {
    say("http", "POST /chat", "cinebot.py"); say("llm", "Ask the model for JSON (simulated here)", "llm.py"); await wait(900);
    say("check", "Pydantic checks the reply's shape. A bad one is retried", "llm.py");
    const a = chat(body.message); say("db", `Save the exchange with ${a.movies.length} movies`, "database.py");
    return { ...a, session_id: "demo" };
  }
  if (path.endsWith("/ratings")) { liked[body.title] = body.liked; say("db", `Save rating. The next prompt will mention it`, "database.py"); return null; }
  if (path.startsWith("/rooms/demo")) {
    const code = Array.from({ length: 5 }, () => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 31)]).join("");
    room = { code, status: "lobby", movies: [], members: [{ name: body.name.trim(), taste: body.taste, votes: {} },
      ...Object.entries(DEMO_FRIENDS).map(([name, taste]) => ({ name, taste, demo: true, votes: {} }))] };
    say("http", `POST /rooms/demo creates room ${code}`, "rooms.py");
    return { code, member_id: "me" };
  }
  if (path.endsWith("/start")) {
    if (room.status !== "lobby") throw [409, "This room has already started."];
    room.status = "picking"; say("http", "POST /start. A second click can't start it twice", "database.py"); push("Tell every screen we're picking");
    say("llm", "Send everyone's tastes to the model (simulated here)", "llm.py"); await wait(1700);
    const s = shortlist(room.members); say("check", "Check the shape, drop unknown titles, keep 6 movies", "tmdb.py");
    room.movies = s.movies; room.status = "voting"; push("Voting opens on every screen");
    const here = room; here.members.filter((m) => m.demo).forEach((m) => friend(m, s.votes.map((v) => v[m.name]), here));
    return null;
  }
  if (path.endsWith("/vote")) { await wait(160); say("vote", `${room.members[0].name} voted on movie ${body.movie + 1}`, "rooms.py"); vote(room.members[0], body.movie, body.vote); return null; }
  if (path.endsWith("/finish")) { room.status = "done"; push("Host ended voting"); return null; }
  throw [404, "Not available in this demo."];
}
window.fetch = async (path, options = {}) => {
  try {
    const data = await handle(options.method || "GET", path, options.body ? JSON.parse(options.body) : null);
    return data === null ? new Response(null, { status: 204 }) : new Response(JSON.stringify(data), { status: 200 });
  } catch (e) { if (!Array.isArray(e)) throw e; return new Response(JSON.stringify({ detail: e[1] }), { status: e[0] }); }
};
window.WebSocket = class extends EventTarget {
  constructor() { super(); live = this; setTimeout(() => this.dispatchEvent(new Event("open")), 20); }
  send() { say("ws", "Live connection open", "rooms.py"); push(); }
  close() { if (live === this) live = null; room = null; }
};
}
