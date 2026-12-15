# Moncherie Snacks Shop 車記小食店

A cosy browser game about a small Hong Kong street snack shop in the 1980s.
You make milk tea and coffee, cook curry fish balls, steam fish siu mai and rice rolls,
and pack sweets and bottled drinks for your customers.
There are no timers. Take your time, no one is rushing you.

**Live game:** https://monicafeis.github.io/moncherie-snacks-shop/

> **Best in Google Chrome.** The game works in all modern browsers, but the sound and music work best in Chrome.
> In Safari the game may be silent. See [Browsers and sound](#browsers-and-sound).

---

## Contents

1. [Concept](#concept)
2. [How to play](#how-to-play)
3. [Features](#features)
4. [Design decisions](#design-decisions)
5. [Bugs and fixes](#bugs-and-fixes)
6. [Testing](#testing)
7. [Tech](#tech)
8. [Files](#files)
9. [Browsers and sound](#browsers-and-sound)
10. [Run it locally](#run-it-locally)
11. [Deploy on GitHub Pages](#deploy-on-github-pages)
12. [Ideas for later](#ideas-for-later)
13. [Credits](#credits)

---

## Concept

I grew up in Hong Kong. Small street snack shops (小食店) were part of everyday life:
curry fish balls on a stick, rice rolls with sweet sauce, milk tea in a Black & White cup,
sweets in big glass jars, glass bottles of Vitasoy.
Many of these shops are gone now.

This game brings that shop back as a calm, friendly place.

**Goals**

- **Cosy, not stressful.** No countdown and no angry customers. The clock only moves when you serve someone.
- **Learn by doing.** Each food is made step by step, close to the real way (for example, milk tea is pulled through a tea sock 3 times).
- **Bilingual.** All text is in Cantonese and English, with real Hong Kong food names (茶走, 鴛鴦, 燒賣).
- **My own visual style.** Coloured-pencil illustrations, a 1980s Hong Kong colour palette (shop green, red and cream, gold lines).
- **Works everywhere.** Desktop and phone, no install, no framework.

**Target players:** casual players, people who miss old Hong Kong, and people curious about Hong Kong food.

---

## How to play

1. Ring the bell on the order ticket to get a customer.
2. Each item on the ticket has a button. It takes you to the right counter.
3. Make the food step by step, then pack it: paper bowl, stick or plastic bag.
4. When everything is on the serving counter, tap **上菜收錢 Serve** to get coins.
5. Spend coins in the **舖頭 Shop menu** on new products, decorations and regulars.

---

## Features

- **Hand games like Cooking Mama:** drag the food into the pot, tilt the painted hot water pot, jug or ladle to pour,
  stir in circles with the painted spoon or ladle, swipe to cut, roll and put on a lid, tap with the painted hand. The painted pictures fade smoothly with your hand.
  Cosy rules: no timer, no score, no stars and no fail. The Next button still works (keyboard, screen readers).
- **Counter screens in Cherry's own design:** the 車記小食店 logo under a red and cream awning, labelled Back and Reset
  buttons, step dots on one line, a "do it 3 times" picture row, a green "ready!" banner with the painted tick,
  and the recipe line at the bottom. The order ticket has a clipped number tag, a "Ready to serve" bell
  and a steel serving tray. Each order line shows the Chinese name in bold with the English under it.
- **Sweets and drinks counters:** the painted candy jars and drinks fridge are the menu. Tap a jar or a bottle,
  and it goes into a short order tray row (for example 2/9). Tap it in the tray to put it back.
- **Mystery drink:** you are free to put in the wrong things. A wrong mix turns into a rainbow mystery drink:
  the customer says something funny, you lose 5 coins for the wasted drink, and you make it again.
- **Realistic cooking pictures:** every counter follows a painted animation, one picture per real step.
  The drinks are made in the Black & White cup: the tea leaves or coffee are ready on the picture, you drag them
  into the tea sock, pour hot water, pull the sock, pour the tea into the cup, add milk or sugar, then stir. Moving your hand moves the picture forward, so you really "cook" it.
- One shop picture with invisible buttons on top. The counters the order needs glow softly.
- One order ticket for the whole order: status (等候中 Pending, 製作中 Preparing, 完成 Completed),
  each item with a "go" button, the serving counter, and the Serve button.
- Every counter uses the same frame: the picture on the left, the step, a hint and one "Next" button on the right.
- Step-by-step processes with animations:
  - **Milk tea:** tea leaves into the sock, hot water, pull the sock 3 times, pour into the cup, milk and sugar, stir
  - **Coffee:** coffee into the filter, hot water, pull 2 times, pour, milk or sugar if you like, stir
  - **Curry fish balls:** fish balls into the pot, pour curry with the ladle, stir 3 times, chilli oil yes or no (yes: tilt the spoon to drizzle it)
  - **Fish siu mai:** siu mai into the bamboo steamer, steam, tilt the soy sauce bottle to pour, then chilli oil yes or no (yes: tilt the spoon)
  - **Rice rolls:** batter, steam, roll, cut 2 times, then any mix of 4 sauces: tap a sauce, then tilt its little bowl to pour it (a painted plate for every mix)
- When you pick a drink, the right tea leaves or coffee are already on the picture (鴛鴦 gets both)
- Packing follows real snack-shop rules. Only the packages that fit are shown:

  | Food | Package |
  | --- | --- |
  | 魚蛋 Fish balls | Paper bowl or bamboo stick (you choose) |
  | 魚肉燒賣 Fish siu mai | Paper bowl or bamboo stick (you choose) |
  | 腸粉 Rice rolls | Paper bowl only (picked automatically) |
  | Bottled drinks | Plastic bag only (picked automatically) |
  | Sweets | Plastic bag only (picked automatically) |

  Several foods can share one paper bowl. Food is packed first, then the plastic bag.
  Anything can be taken out again and put back.
- Clear messages when something is wrong (wrong package, wrong sauce, a bag that still needs drinks)
- Time of day: the shop changes from day to sunset to night (painted versions of the shop), lights switch on at night
- Shop day from 07:00 to 19:00, daily goal, day summary, achievements
- Unlockable products, decorations (light bulbs, coffee and milk tea sign, shop cat)
  and up to 3 regulars sitting on the stools
- Progress is saved in the browser

---

## Design decisions

| Decision | Why |
| --- | --- |
| **No timers.** The clock moves only when you serve (30 minutes per customer). | Cooking games are often stressful. I wanted a calm game you can play slowly, on a phone, anywhere. |
| **One big shop picture with invisible buttons on top.** | The shop looks like an illustration, not like an app. Positions are in percent, so it scales on every screen. |
| **One order ticket for the whole order** (first version had a cloud, a mat, a bell and tabs). | Testers said there were "too many boxes" and things overlapped. One ticket shows the customer, the items, the counter and the Serve button in one place. |
| **Hand games instead of only buttons (Cooking Mama style).** No timer, no score, no fail. (A star score was tried first and taken out: it made a calm game feel like a test.) | Tapping a button felt like filling a form. Doing the action with your hand (pulling tea, stirring curry) is more fun and teaches the real steps. Keeping it cosy fits the calm feeling of the game. The Next button stays for keyboard and screen reader players. |
| **Mistakes are allowed, but kind.** | Blocking wrong ingredients made the drink counter feel like a form. Letting players mix freely is more fun; a small cost (5 coins) and a funny line make a mistake a moment to laugh at, not a fail screen. |
| **Realistic step pictures instead of drawings on top.** | The old pictures were one finished scene with covers and flying icons on top. Real step-by-step paintings look calmer and show how the food is really made. The drinks now use the cup, which is how a cha chaan teng makes a single drink. |
| **Same frame for every counter.** | Players learn the layout once. Picture on the left, step and one "Next" button on the right. |
| **One "Next" button that does the step.** | Fewer things to look for. The hint always says what to tap. |
| **Guided drink recipes.** Ingredients a drink does not use are blocked. | In testing I made a "mystery drink" myself and did not know why. The guide teaches the real recipe instead. |
| **Packing is its own step.** Bowl or stick for food, plastic bag only for sweets and drinks. | This is how real snack shops pack food. It also makes the "wrong packing" mistake easy to explain. |
| **Mixed bowl.** Fish balls, siu mai and rice rolls can share one bowl. | Real customers ask for this (三拼). |
| **Take out and put back.** | Players can fix a mistake without starting again. |
| **Removed piece counts and portion sizes.** | No order ever asked for 3, 5 or 8 pieces, so it was an extra tap that changed nothing. |
| **Sauces: soy sauce is the default for siu mai, chilli oil is extra.** | This is how siu mai is usually served in Hong Kong. |
| **A painted picture for every sauce mix** (rice rolls). | I tried drawing sauces with code and layering cut-out sauces. Both looked flat and did not match the pencil style, so every mix uses a painting. |
| **Day, sunset and night are painted pictures, not colour filters.** | A colour filter made the bright art look grey. Painted versions keep the style and let the lamps glow. |
| **Decorations are not in the default shop.** | Light bulbs and the coffee sign were taken out of the shop picture so they can be unlocked. |
| **Green and gold frame, plaques for the numbers.** | Inspired by old Hong Kong shop signs. Plain dark green page on phones, mosaic floor tiles on wide screens. |
| **No framework.** Plain HTML, CSS and JavaScript modules. | Small, fast, easy to host on GitHub Pages, and good practice for front-end basics. |

---

## Bugs and fixes

| Bug | Cause | Fix |
| --- | --- | --- |
| Buttons did not work at the start ("cannot play"). | The JavaScript modules were opened from a file, not a web server. | Added a one-file build for sharing, and the README explains Live Server. |
| Things overlapped on the shop picture. | Labels, cloud and tips were drawn on top of the art. | Moved all text to the order ticket; the shop picture only has invisible buttons. |
| A two-food bowl was counted twice. | An `else` was attached to the wrong `if`, so foods went in as a bowl **and** as single dishes. | Fixed the `if/else`; a test bot now checks mixed bowls. |
| Changing the package reset the "taken out" items. | The package change cleared the whole packing state. | Only the package choice changes now. |
| Wrong packing (stick instead of bowl) was accepted. | Many orders did not say how to pack, so any package matched. | Every fish ball and siu mai order now asks for a bowl or a stick, and a clear "wrong packing" message shows. |
| Food could not be put back after taking it out of the package. | Taken-out food had no button to return. | Added a "Waiting to pack" row: tap to put it back. |
| Sweets and drinks could not go in the same bag. | The sweets counter went straight to packing. | The counter now sends you to the drinks first if the bag needs both, and a bag with missing items cannot be finished. |
| The packing screen showed packages that did not fit (a stick for rice rolls, a bag for food). | All three packages were always shown. | Only the packages that fit are shown. If only one fits, it is picked automatically and marked "自動 Auto". |
| The "Next" button covered the last choices on phones. | The sticky button sat over the panel. | Added space at the bottom of the panel. |
| No sound in Safari. | Safari only allows sound after a tap, and can keep it paused. | The sound now starts again on each tap. It works in Chrome; Safari can still block it, so the README says to use Chrome. |
| The counter screens were too long on phones and desktop. | The picture, a big tray, a long list of buttons and tips were all stacked. | The picture is the menu now, the tray is one short row, and on desktop the panel scrolls inside the screen. |
| After an update, the live game still showed the old version. | The browser kept old copies of the JS and CSS files. | `tools/version.py` adds a version number to every file (with an import map for the JS modules), so the browser loads the new files. |
| The browser tab showed a grey letter instead of the shop logo. | The page had no tab icon (favicon). | Added `favicon.ico` with the girl and the cat from the logo, and a full-logo icon for the phone home screen. |
| The pinned order ticket covered the station. | The ticket was sticky on every view. | It is only pinned on the shop view now. |
| The bell was below the screen on laptops. | The shop picture was too tall. | The shop scales so the shop and ticket fit one screen. |
| Phone: the shop was too wide, then navbar text was cut off. | Fixed widths. | The scene fits the screen width; badges are flexible with small labels. |
| The milk tea counter sign had no name. | It only used an icon. | All 7 counter signs now share one style: picture, Chinese name, English name. |
| The siu mai board looked locked after unlocking. | The board was painted greyed-out in the art. | Brightened the board in the day, sunset and night pictures. |
| Rice roll plate showed sesame seeds when they were not picked. | Any 2 sauces showed the "all sauces" plate. | Every one of the 16 sauce mixes now has its own plate. A test checks all 16 in both tap orders. |
| Coffee used the milk tea pictures and words. | Coffee shared the tea steps. | Coffee has its own steps, button pictures and animation. |
| Unlockable sign area glowed before the sign was bought. | The tap area was always there. | The tap area only appears after unlocking. |
| Regulars and the cat looked too small or floating. | Positions came from the old shop picture. | Measured the stools and floor in the new picture; regulars sit on the stools and the cat sits on the floor with a shadow. |
| The day went too fast. | Each customer moved the clock 1 hour (12 a day). | Now 30 minutes (24 a day). |
| Fish balls and siu mai showed covers and flying icons on top of the art. | The art showed the finished food, so layers had to hide it. | Replaced with one painted picture for each step; the layers are gone. |
| The drinks went into a pot, then a saucer step, then the cup. | The first animation was made with a pot. | Rebuilt the drink counter around the cup animations: 5 steps, no saucer step. |
| The game did not start on iPhone. | The one-file version was 15 MB, mostly pictures. | The build now makes the pictures smaller for the one file (6.6 MB). |
| The hand games felt jumpy. | The picture jumped from one frame to the next, and the step played the animation again after the game. | Two pictures now fade into each other while you move, and the step runs at once after the game. |
| Lock icons were painted into new scene pictures. | The pictures were made from game screenshots. | A script puts the clean locked items back and recolours them to the light. |

---

## Testing

**Automated play test (Playwright).** A test bot plays full shop days:
every order type, packing, the day summary and the next day.
It runs on desktop (1440 × 900, 1280 × 720) and phone (390 × 844) and checks there are no errors in the console.

**Hand game test.** A second bot plays every hand game with real mouse moves (drag, pull, stir, hold, tap, cut, swipe) on desktop and phone sizes, and serves the order.

**Feature checks**

- Every rice roll sauce mix (16 mixes, in both tap orders) shows the right plate
- Wrong packing and wrong sauce show a message and keep the Serve button locked
- Take out and put back while packing
- Sweets and drinks in one bag
- Coffee process from start to finish
- Day, sunset and night pictures, with and without the light bulbs
- Unlocking products, decorations and regulars; the sign area only works after unlocking

**Manual testing** on desktop browsers and phones by me and friends.

---

## Tech

- HTML5, CSS3 and plain JavaScript (ES modules), no framework
- Game data in JSON files (`assets/data`)
- Progress is saved in the browser with localStorage
- Sound effects and soft background music made with the Web Audio API (no sound files)
- Positions on the shop picture are in percent, so it scales on every screen
- Python scripts (in `tools/`) to cut out drawings and prepare scene pictures

---

## Files

```
index.html                  the page
assets/css/style.css        all the styles
assets/data/products.json   products, prices and unlock costs
assets/data/orders.json     what customers order (Cantonese and English)
assets/data/shop.json       buttons on the shop picture, decorations, regulars, levels
assets/images/              all pictures
assets/js/main.js           starts the game and connects everything
assets/js/game.js           shared game object
assets/js/state.js          save and load
assets/js/catalog.js        product names, pictures, and checking if an item is right
assets/js/orders.js         new orders, checking and serving
assets/js/scene.js          shop picture, order ticket, decorations, regulars
assets/js/panels.js         Shop menu: products, decorations and regulars, progress
assets/js/messages.js       short messages in Cantonese and English
assets/js/progress.js       shop day, clock, daily goal and achievements
assets/js/overlay.js        opening card and day summary
assets/js/sound.js          sound effects and background music
assets/js/helpers.js        small shared helpers
assets/js/stations/gestures.js  the hand games (drag, pull, stir, hold, tap, cut, swipe)
assets/js/stations/         one file for each counter: tea, fishball, siumai, riceroll, candy, drinks, bag (packing)
                            closeup.js = the shared counter frame, shelf.js = shared code for candy and drinks
tools/bundle.py             builds a one-file version of the game (for sharing)
tools/version.py            adds version numbers to the CSS and JS files, so players get the new files
tools/cutout.py             cuts a drawing out of its paper background
tools/time_scene.py         lines up a day / sunset / night picture and removes painted lock icons
```

---

## Browsers and sound

| Browser | Game | Sound and music |
| --- | --- | --- |
| Google Chrome (Mac, Windows, Android) | ✓ | ✓ Works (tested) |
| Microsoft Edge | ✓ | ✓ Should work (Edge is built like Chrome) |
| Firefox | ✓ | Should work |
| Safari on Mac | ✓ | May be silent |
| Safari on iPhone and iPad | ✓ | May be silent |

**How the sound works:** there are no sound files. The bell, pops, pouring, coins and the soft
background music are all made in code with the Web Audio API.

**Why there may be no sound:** browsers do not allow a page to play sound until the player taps or clicks.
So the music starts after your first tap. Safari is the strictest browser: it can keep the sound
paused even after a tap. I added code that starts the sound again on every tap, but Safari can still block it.

**If there is no sound:**

1. Tap or click anywhere in the game once, then wait 2 seconds.
2. Check that the ♪ button (top right) is on.
3. In Safari on Mac: Safari → Settings → Websites → Auto-Play → set this site to "Allow All Auto-Play".
4. On iPhone: turn the ring switch off silent and turn the volume up.
5. Or play in Google Chrome.

---

## Run it locally

The game loads its JSON data and JS modules, so it needs a small web server
(double-clicking `index.html` will not work).

- In VS Code: install the **Live Server** extension, right-click `index.html`, choose "Open with Live Server".
- Or in a terminal, in this folder: `python3 -m http.server` and open http://localhost:8000

---

## Deploy on GitHub Pages

1. Push the repo to GitHub (or upload the files on github.com).
2. Go to **Settings → Pages**, choose "Deploy from a branch", branch `main`, folder `/ (root)`.
3. After a minute the game is live at `https://<your-username>.github.io/<repo-name>/`.

**Before each update, run:**

```
python3 tools/version.py
```

It puts a version number on the CSS and JS files in `index.html` (for example `style.css?v=284966a9`).
Browsers keep old copies of these files, so without it players can still see the old game after an update.
The number is made from the file contents, so it only changes when the code changes.

---

## Ideas for later

- More street snacks (egg waffles 雞蛋仔, 碗仔翅)
- Black coffee picture when no milk is added
- More than one customer at a time
- A 1980s wall clock as a decoration
- An AI helper that writes new customer lines in the shop's style (needs a small backend for the API key)

---

## Credits

- Game idea, design, art direction and all illustrations: Moncherie (Monica).
  The illustrations were made by me, from my own sketches, mockups and direction.
- Code: written with help from Claude (Anthropic), reviewed and tested by me.
- Fonts: LXGW WenKai TC and Patrick Hand (Google Fonts).
