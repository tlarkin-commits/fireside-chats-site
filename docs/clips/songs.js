// Fireside Chats song list for the /clips request picker.
// Source: band set list archive (master song list, 91 songs). Keep alphabetical.
window.FIRESIDE_SONGS = [
 "40 Ounces to Freedom",
 "A Bar Song (Tipsy)",
 "Africa",
 "Are You Gonna Be My Girl",
 "Atlantic City",
 "Bad Moon Rising",
 "Ball and Chain",
 "Big Me",
 "Billie Jean",
 "Blinding Lights",
 "Blister in the Sun",
 "Breeze",
 "California Country Boy",
 "Can't You See",
 "Caroline",
 "Cold Hard Bitch",
 "Come As You Are",
 "Comedown",
 "Coming into Los Angeles",
 "Dancing On My Own",
 "Dani California",
 "Dead Flowers",
 "Fat Bottomed Girls",
 "Feel So Close",
 "Flagpole Sitta",
 "Folsom Prison Blues",
 "Footloose",
 "Free Fallin'",
 "Get Lucky",
 "Gimme Shelter",
 "Gold Dust Woman",
 "Gold on the Ceiling",
 "Heart in a Cage",
 "Hell I'll Be in Good Company",
 "Hey Driver",
 "Hey What's Up",
 "Ho Hey",
 "Honky Tonk Woman",
 "In the Meantime",
 "Iris",
 "Island in the Sun",
 "Jamming",
 "Just What I Needed",
 "Kids",
 "Lay Down Sally",
 "Levi",
 "Lowrider",
 "Maneater",
 "Mary Jane's Last Dance",
 "Minnie the Moocher",
 "Money",
 "Monkey and the Engineer",
 "Mr. Brightside",
 "My Own Worst Enemy",
 "My Sharona",
 "Silver Lining",
 "Time to Pretend",
 "Need a Favor",
 "Never There",
 "No Woman, No Cry",
 "Ooh La La",
 "Passenger",
 "Pink Pony Club",
 "Plush",
 "Psycho Killer",
 "Revival",
 "Riptide",
 "Rocky Raccoon",
 "Say It Ain't So",
 "Sex & Candy",
 "Shake It Off",
 "Shakedown Street",
 "She Talks to Angels",
 "Simple Man",
 "Smells Like Teen Spirit",
 "Southern Cross",
 "Stir It Up",
 "Sweet Home Alabama",
 "Sympathy for the Devil",
 "Take Me Out",
 "Tennessee Whiskey",
 "The Chain",
 "The Middle",
 "The Way",
 "Wagon Wheel",
 "White Horse",
 "Wish I Knew You",
 "Wolf Like Me",
 "Wonderwall",
 "Wooly Bully",
 "Yellow",
 "Yer So Bad",
 "Your Love"
];

// Artist for each song, looked up when requests are displayed (stored requests keep only the song title).
// Source: Tom's Ultimate Guitar tabs (artist field), with the master song list as a fallback.
// Songs missing here have no known artist on file. Lookup helper: window.firesideArtist(song).
window.FIRESIDE_ARTISTS = {
  "A Bar Song (Tipsy)": "Shaboozey",
  "Africa": "Toto",
  "Are You Gonna Be My Girl": "Jet",
  "Atlantic City": "The Band",
  "Bad Moon Rising": "Creedence Clearwater Revival",
  "Big Me": "Foo Fighters",
  "Billie Jean": "Chris Cornell",
  "Blinding Lights": "The Weeknd",
  "Blister in the Sun": "Violent Femmes",
  "Can't You See": "The Marshall Tucker Band",
  "Cold Hard Bitch": "Jet",
  "Come As You Are": "Nirvana",
  "Comedown": "Bush",
  "Coming into Los Angeles": "Arlo Guthrie",
  "Dancing On My Own": "Robyn",
  "Dancing On My Own (Robyn)": "Robyn",
  "Dani California": "Red Hot Chili Peppers",
  "Dead Flowers": "The Rolling Stones",
  "Fat Bottomed Girls": "Queen",
  "Feel So Close": "Calvin Harris",
  "Flagpole Sitta": "Harvey Danger",
  "Folsom Prison Blues": "Johnny Cash",
  "Footloose": "Kenny Loggins",
  "Get Lucky": "Daft Punk feat. Pharrell Williams & Nile Rodgers",
  "Gimme Shelter": "The Rolling Stones",
  "Gold Dust Woman": "Fleetwood Mac",
  "Gold on the Ceiling": "The Black Keys",
  "Heart in a Cage": "The Strokes",
  "Hell I'll Be in Good Company": "The Dead South",
  "Hey Driver": "Zach Bryan",
  "Hey What's Up": "4 Non Blondes",
  "Ho Hey": "The Lumineers",
  "Honky Tonk Woman": "The Rolling Stones",
  "In the Meantime": "Spacehog",
  "In the Meantime (Spacehog)": "Spacehog",
  "Iris": "Goo Goo Dolls",
  "Island in the Sun": "Weezer",
  "Just What I Needed": "The Cars",
  "Kids": "MGMT",
  "Kids (MGMT)": "MGMT",
  "Lay Down Sally": "Eric Clapton",
  "Levi": "Old Crow Medicine Show",
  "Maneater": "Hall & Oates",
  "Mary Jane's Last Dance": "Tom Petty and The Heartbreakers",
  "Minnie the Moocher": "The Blues Brothers",
  "Money": "Pink Floyd",
  "Monkey and the Engineer": "Grateful Dead",
  "Mr. Brightside": "The Killers",
  "My Own Worst Enemy": "Lit",
  "My Sharona": "The Knack",
  "Need a Favor": "Jelly Roll",
  "Never There": "Cake",
  "Never There (Cake)": "Cake",
  "No Woman, No Cry": "Bob Marley & The Wailers",
  "Ooh La La": "Faces",
  "Passenger": "Iggy Pop",
  "Plush": "Stone Temple Pilots",
  "Psycho Killer": "Talking Heads",
  "Revival": "Zach Bryan",
  "Revival (Zach Bryan)": "Zach Bryan",
  "Riptide": "Vance Joy",
  "Rocky Raccoon": "The Beatles",
  "Say It Ain't So": "Weezer",
  "Sex & Candy": "Marcy Playground",
  "Shake It Off": "Taylor Swift",
  "Shakedown Street": "Grateful Dead",
  "She Talks to Angels": "The Black Crowes",
  "Silver Lining": "Mt. Joy",
  "Simple Man": "Lynyrd Skynyrd",
  "Smells Like Teen Spirit": "Nirvana",
  "Southern Cross": "Crosby, Stills & Nash",
  "Stir It Up": "Bob Marley & The Wailers",
  "Stir It Up / 40 Ounces to Freedom": "Bob Marley & The Wailers",
  "Sweet Home Alabama": "Lynyrd Skynyrd",
  "Sympathy for the Devil": "The Rolling Stones",
  "Take Me Out": "Franz Ferdinand",
  "Tennessee Whiskey": "Chris Stapleton",
  "The Chain": "Fleetwood Mac",
  "The Middle": "Jimmy Eat World",
  "The Way": "Fastball",
  "Time to Pretend": "MGMT",
  "Wagon Wheel": "Old Crow Medicine Show",
  "White Horse": "Chris Stapleton",
  "Wish I Knew You": "The Revivalists",
  "Wolf Like Me": "Lera Lynn",
  "Wonderwall": "Oasis",
  "Yellow": "Coldplay",
  "Yer So Bad": "Tom Petty",
  "Your Love": "The Outfield"
};
(function () {
  function norm(x) {
    x = String(x || "").toLowerCase().replace(/&/g, " and ").replace(/['’]/g, "");
    x = x.replace(/[^a-z0-9]+/g, " ").trim();
    return x.replace(/^the /, "");
  }
  var idx = null;
  function build() {
    idx = {};
    var A = window.FIRESIDE_ARTISTS || {};
    Object.keys(A).forEach(function (k) {
      var n = norm(k); if (n && !idx[n]) idx[n] = A[k];
      var bare = norm(k.replace(/\([^)]*\)/g, " ")); if (bare && !idx[bare]) idx[bare] = A[k];
    });
  }
  /** Artist for a song title, or "" if unknown. Handles "Song (Artist)" and "A / B" titles. */
  window.firesideArtist = function (song) {
    if (!idx) build();
    var s = String(song || "");
    var tries = [s, s.replace(/\([^)]*\)/g, " ")].concat(s.split("/"));
    for (var i = 0; i < tries.length; i++) { var a = idx[norm(tries[i])]; if (a) return a; }
    return "";
  };
})();

/** True if a request matches a song on our list (songs.js or tonight.js), ignoring case and punctuation.
 *  Anything else is a fan write-in. */
window.firesideIsListed = function (song) {
  function n(x) { return String(x || "").toLowerCase().replace(/['\u2019]/g, "").replace(/[^a-z0-9]+/g, " ").trim(); }
  var want = n(song);
  if (!want) return true;
  var wantBare = n(String(song).replace(/\([^)]*\)/g, " "));
  var lists = (window.FIRESIDE_SONGS || []).slice();
  (window.FIRESIDE_TONIGHT || []).forEach(function (g) { (g.songs || []).forEach(function (t) { lists.push(t); (String(t).split("/")).forEach(function (p) { lists.push(p); }); }); });
  for (var i = 0; i < lists.length; i++) {
    var t = n(lists[i]);
    var bare = n(String(lists[i]).replace(/\([^)]*\)/g, " "));
    if (t === want || bare === want || t === wantBare || (bare && bare === wantBare)) return true;
  }
  return false;
};

// ---- Active show ----
// Show ids look like "shamrock-2026-12-12". Pages opened without ?show= (or with ?show=general)
// use the current or next show here instead of "general". Keep in sync with docs/gigs.js.
window.FC_SHOWS = [
  { id: "shamrock-2026-12-12", date: "2026-12-12" }
];
window.fcActiveShow = function () {
  var today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" }); // YYYY-MM-DD
  var list = (window.FC_SHOWS || []).slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; });
  for (var i = 0; i < list.length; i++) if (list[i].date >= today) return list[i].id;   // current or next
  return list.length ? list[list.length - 1].id : "general";                           // else most recent
};
window.fcResolveShow = function (raw) {
  var s = String(raw || "").trim().slice(0, 80).replace(/[^A-Za-z0-9._\- ]/g, "");
  if (!s || s.toLowerCase() === "general") return window.fcActiveShow();
  return s;
};
/** "YYYY-MM-DD" of a show id, or "". */
window.fcShowDate = function (show) { var m = /(\d{4}-\d{2}-\d{2})/.exec(String(show || "")); return m ? m[1] : ""; };
/** True if a timestamp falls on the show day or the day before (LA time), so "general" rows sent before doors still count. */
window.fcNearShowDay = function (ts, show) {
  var d = window.fcShowDate(show); var t = Date.parse(ts);
  if (!d || isNaN(t)) return false;
  var day = new Date(t).toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });
  var prev = new Date(Date.parse(d + "T12:00:00Z") - 86400000).toISOString().slice(0, 10);
  return day === d || day === prev;
};
