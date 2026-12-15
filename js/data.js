// Highrise Hustle: static game data
const SAVE_KEY = 'highrise-hustle-v1';      // same key as v1 so old saves are found and migrated
const DAY_LEN = 150, FH = 58, GROUND = 118, MAXLV = 10;

const SKILLS = {
  service:     { n: 'Service',     c: '#e8932a' },
  tech:        { n: 'Tech',        c: '#3f7fd6' },
  fitness:     { n: 'Fitness',     c: '#23a26c' },
  hospitality: { n: 'Hospitality', c: '#9a62d0' },
  nightlife:   { n: 'Nightlife',   c: '#d93d74' }
};

// kind: lobby | home | biz | fac (facility)
// demand: [day, night] customer demand; products: [name, unit price]
const TYPES = {
  lobby:  { name: 'Lobby', kind: 'lobby', cost: 0, body: '#d8c3a0', trim: '#a8875a', unlock: 0,
            desc: 'The front door. Visitors tip a little, more as your population grows.' },
  apt:    { name: 'Apartments', kind: 'home', cost: 1, body: '#ef8a6f', trim: '#b65840', unlock: 0,
            desc: 'Homes for residents. They pay rent and can work in your tower.' },
  cafe:   { name: 'Café', kind: 'biz', skill: 'service', cost: 1.2, body: '#f5bf4f', trim: '#c38a16', unlock: 0,
            demand: [1.2, .35], products: [['Coffee', 2], ['Pastries', 3], ['Brunch', 5]],
            desc: 'Busy mornings and lunchtimes. Residents love a café close to home.' },
  office: { name: 'Offices', kind: 'biz', skill: 'tech', cost: 1.5, body: '#7aa6dc', trim: '#4a73a8', unlock: 0,
            demand: [1.4, .1], products: [['Printing', 4], ['Web design', 6], ['Consulting', 9]],
            desc: 'Strong earners during working hours, dead at night.' },
  shop:   { name: 'Corner shop', kind: 'biz', skill: 'service', cost: 1.3, body: '#e86f8e', trim: '#b2405f', unlock: 1,
            demand: [1, .6], products: [['Snacks', 3], ['Flowers', 5], ['Gadgets', 8]],
            desc: 'Steady sales day and evening. A shop in the tower keeps residents happy.' },
  gym:    { name: 'Gym', kind: 'biz', skill: 'fitness', cost: 1.7, body: '#5fc39c', trim: '#2f8c67', unlock: 2,
            demand: [1, .7], products: [['Day pass', 3], ['Classes', 5], ['Coaching', 8]],
            desc: 'Residents love having one, but it is noisy for the floors right next to it.' },
  hotel:  { name: 'Hotel', kind: 'biz', skill: 'hospitality', cost: 2.6, body: '#b18bd8', trim: '#7d58a6', unlock: 3,
            demand: [.8, 1.2], products: [['Room', 8], ['Suite', 12], ['Spa day', 20]],
            desc: 'Guests check in around the clock. Pricey to run, very profitable.' },
  lounge: { name: 'Sky lounge', kind: 'biz', skill: 'nightlife', cost: 4, body: '#34395e', trim: '#1d2140', unlock: 4,
            demand: [.3, 1.6], products: [['Mocktails', 10], ['Live music', 16], ['VIP tables', 26]],
            desc: 'Comes alive after dark. Loud for anyone living next door.' },
  staffroom: { name: 'Staff room', kind: 'fac', cost: 1.4, body: '#9aa3b5', trim: '#646d82', unlock: 0,
            desc: 'Base for up to 3 building staff: janitors, technicians and security.' },
  training: { name: 'Training centre', kind: 'fac', cost: 2, body: '#e6c86e', trim: '#b0922f', unlock: 2,
            desc: 'Two seats where anyone can learn a skill, lose a bad habit or level up.' }
};

const TRAITS = {
  'Speedy':     { good: true,  d: 'Works 25% faster' },
  'Charming':   { good: true,  d: 'Customers pay 10% more on their floor' },
  'Night owl':  { good: true,  d: '40% more work at night' },
  'Early bird': { good: true,  d: '30% more work by day' },
  'Tidy':       { good: true,  d: 'Their floor gets dirty half as fast' },
  'Loyal':      { good: true,  d: 'Never quits or moves out' },
  'Ambitious':  { good: true,  d: 'Learns 50% faster' },
  'Lazy':       { good: false, d: 'Works 25% slower' },
  'Clumsy':     { good: false, d: 'Their floor wears out 50% faster' },
  'Grumpy':     { good: false, d: 'Always 10 mood lower' }
};

// Where a tower can be built. Each site has its own rules and its own look.
const SITES = {
  harbor: { n: 'Harbor City', d: 'A balanced city by the water. No surprises.', mods: {},
            sky: ['#0b1033', '#4aa8ef', '#2a2560', '#9ad6fb', '#3b3a7a', '#c9ecff'], ground: ['#3d6b3a', '#6fbf5b'], city: ['#262a5a', '#7fa0cc'] },
  beach:  { n: 'Sunny Bay', d: 'Tourists everywhere: hotels and lounges get 50% more customers. Salty air wears floors out 50% faster.',
            mods: { demand: { hotel: 1.5, lounge: 1.5 }, wear: 1.5 },
            sky: ['#1a1040', '#38b6e8', '#3d1f5c', '#8fe0f5', '#6a2f62', '#ffe2b8'], ground: ['#8a7a4a', '#f0d79a'], city: ['#3a2a5a', '#e2b98a'] },
  tech:   { n: 'Silicon Flats', d: 'Start-ups love it: offices get 60% more customers. Staff expect 30% higher wages.',
            mods: { demand: { office: 1.6 }, wage: 1.3 },
            sky: ['#06142a', '#5a8ff0', '#14204a', '#a9c4ff', '#1d2e5e', '#e0e8ff'], ground: ['#2a4a4a', '#5aa89a'], city: ['#12304a', '#7a9ac8'] },
  snow:   { n: 'Snowpeak', d: 'Cold and cosy: cafés and gyms get 40% more customers. Slushy boots make floors 40% dirtier.',
            mods: { demand: { cafe: 1.4, gym: 1.4 }, dirt: 1.4 }, snow: true,
            sky: ['#101a33', '#8db4d8', '#2a3556', '#c8dcef', '#4a5878', '#eef4fa'], ground: ['#7c8aa0', '#f4f7fb'], city: ['#2e3a58', '#9fb0c8'] }
};

// The tower becomes a city landmark once all of these are met.
const LANDMARK_REQ = [['stars', 5], ['floors', 40], ['alltypes', 10], ['contracts', 10], ['prestige', 80]];

// Department heads: an always-on perk and an ability with a cooldown.
const HEADS = {
  res: { n: 'Residential head', stars: 2, cost: 3000, color: '#ef8a6f',
         perk: 'Collects rent and lobby tips for you. Residents +2 mood per level.',
         act: 'Block party', actD: 'Everyone in the tower gets +25 mood.', cd: 300, dur: 0 },
  com: { n: 'Commercial head', stars: 2, cost: 4000, color: '#3f7fd6',
         perk: 'Collects sales for you and reorders standard stock when shelves run low.',
         act: 'Flash sale', actD: 'Every business sells three times as fast for 45 s.', cd: 360, dur: 45 },
  fac: { n: 'Facilities head', stars: 3, cost: 6000, color: '#2fa3a0',
         perk: 'Floors get dirty and wear out 8% slower per level. Calls repairs on broken floors.',
         act: 'All hands', actD: 'Cleans and repairs every floor and elevator at once.', cd: 420, dur: 0 }
};

const ROLES = {
  janitor: { n: 'Janitor',    c: '#2fa3a0', d: 'Cleans the dirtiest floors.' },
  tech:    { n: 'Technician', c: '#e07b2a', d: 'Repairs worn and broken floors.' },
  guard:   { n: 'Security',   c: '#4a5a8a', d: 'Keeps noisy floors calm and stops trouble.' }
};

// What the tower needs to earn each star. Stars unlock new floor types.
const STAR_REQ = {
  2: [['pop', 10], ['mood', 50]],
  3: [['pop', 30], ['mood', 58], ['bstaff', 1], ['types', 4]],
  4: [['pop', 60], ['mood', 64], ['wait', 12], ['types', 5]],
  5: [['pop', 100], ['mood', 70], ['wait', 10], ['types', 6], ['prestige', 30], ['contracts', 4]]
};

const HOURS = { day: 'Day', night: 'Night', '24': '24 h' };
const PRICE = [ { n: 'Low', p: .8, d: 1.35 }, { n: 'Fair', p: 1, d: 1 }, { n: 'High', p: 1.3, d: .7 } ];

const FIRST = ['Ada','Bo','Cleo','Dev','Eli','Fern','Gus','Hana','Ines','Jun','Kai','Lena','Milo','Nia','Omar','Pip','Quinn','Rosa','Sami','Tess',
  'Uma','Vik','Wren','Xia','Yara','Zeke','Ari','Bea','Cy','Dina','Ezra','Faye','Gil','Hugo','Ida','Jax','Kira','Lou','Mae','Ned','Ola','Pia',
  'Remy','Sol','Tia','Ugo','Vera','Wes','Yuki','Zoe','Ana','Ben','Cal','Dot','Emi','Finn','Gia','Hal','Isa','Jo'];
const LAST = 'ABCDEFGHJKLMNOPRSTVWZ';
const SKIN = ['#f6d5b8','#eab68c','#c98d5f','#91603f','#5e3c26'];
const HAIR = ['#2b1d14','#6b4423','#d9a441','#a33b20','#1d1d1d','#bdbdbd','#3a3a8a'];
const SHIRT = ['#2a2f6b','#ff7a59','#2fbf9f','#c06bd6','#ffcf48','#5b6ee1','#e94f4f','#3aa0a0'];
