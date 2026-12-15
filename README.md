# Highrise Hustle

An original tower management game that runs in the browser and installs as an app. Open `index.html` over a web server (or the GitHub Pages site) to play.

## How it plays

**People and floors**
- Apartments house named residents. Each has a skill (Service, Tech, Fitness, Hospitality or Nightlife), a dream job and sometimes traits like *Speedy* or *Lazy*.
- Businesses (café, offices, corner shop, gym, hotel, sky lounge) need staff. Each of the 3 staff slots unlocks a product. The right skill and a dream job make staff work harder.
- Restock products (standard, or premium at a higher price), set prices and opening hours, and pay wages. The office shows a daily ledger.

**Running the building**
- Residents have a mood, affected by elevator waits, noisy neighbours, dirt, breakdowns, nearby services and their job. Happy residents pay more; very unhappy ones move out.
- Elevators are simulated: people queue at floors and up to 4 cars carry them.
- Floors get dirty and wear out. Hire janitors, technicians and security from a staff room, or pay contractors.
- A 1–5 star rating unlocks new floor types.

**Management**
- Three department heads (residential, commercial, facilities) automate part of the tower and each have an ability on a cooldown.
- A training centre teaches traits, removes bad habits and levels people up.
- Random events ask you to make choices, and contracts with deadlines earn coins and prestige.

**End game**
- Meet the landmark goals and crown your tower with a golden spire.
- Then start a new tower in Harbor City, Sunny Bay, Silicon Flats or Snowpeak, each with its own rules and look, bringing your best people along as legends.

Progress saves in your browser and the tower keeps running while you're away (up to 8 hours). Saves from the first version are converted automatically.

## Install it as an app

1. It deploys to GitHub Pages from `main` through the Actions workflow.
2. Open the site and install it:
   - **iPhone/iPad (Safari):** Share → *Add to Home Screen*.
   - **Android (Chrome):** menu ⋮ → *Install app*.
   - **Desktop (Chrome/Edge):** the install icon in the address bar.

## Code

- `js/data.js`: floor types, skills, traits, heads, sites
- `js/state.js`: saving, loading and migration
- `js/sim.js`: economy
- `js/tower.js`: moods, elevators, upkeep, rating
- `js/boss.js`: heads, training, events, contracts
- `js/legacy.js`: landmarks and new sites
- `js/render.js`: drawing
- `js/ui.js`: panels
- `js/main.js`: start-up and the main loop
