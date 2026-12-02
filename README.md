# Iron Ledger

A free gym log with muscle levels. It installs on an iPhone from Safari, works offline, and keeps your workouts on the phone. No subscription, no app account, no ads.

## Put it on your iPhone

The app files need a free web address once, so your phone can download them. These steps use GitHub Pages. The app's code will be public. Your workouts are never uploaded.

### On your computer

1. Create a free account at https://github.com, or sign in.
2. Make a new **public** repository called `iron-ledger`.
3. On the new repository's page, choose **uploading an existing file**.
4. Drag in **everything inside** this folder, including the `icons` folder. `index.html` must be at the top level of the repository. Choose **Commit changes**.
5. Open **Settings, Pages**. Under **Branch**, pick `main` and `/ (root)`, then **Save**.
6. Wait a minute or two. Your address is `https://YOUR-GITHUB-NAME.github.io/iron-ledger/`

### On your iPhone

1. Open that address in **Safari**.
2. Tap **Share**, then **Add to Home Screen**. If you see **Open as Web App**, leave it on.
3. Open Iron Ledger from its new icon **before logging anything**. Workouts logged in Safari do not appear in the installed app.
4. Leave it open for a few seconds while you are online. Then turn on flight mode and reopen it to check that it works offline.

## Train

The app has three tabs: **Train** for workouts, **History** for past workouts and progress, and **Hero** for levels and settings.

- **Choosing a program:** a program is a saved set of exercises, such as Day 1 or Push. Tap one in Train to see its exercises, then start it or edit it. **Up next** marks the program that comes after the one you did last.
- **Creating programs:** tap **Create a program**, or **Use a template** to add ready-made ones.
- **During a workout:** Train shows only that workout. Enter the weights and reps you actually do, and tick off each set.
- **Changing exercises during a workout:** adding or removing one changes only that workout. When you finish, the app offers to update the program with exercises you added and did, or removed. Skipped exercises stay in the program.
- **Programs without exercises fill themselves in:** they use the exercises, sets and most common reps from their latest workout. If you remove every exercise from a program yourself, it stays empty until you add one.
- **Workout linked to the wrong program, or none:** open it in History, tap **Edit date, program or sets**, then choose its **Program**.
- **Empty workouts:** when you finish one, you can save its exercises as a program.

## Change a workout's date

- **Saved workout:** go to History, open the workout, then tap **Edit date, program or sets**.
- **Workout in progress:** to log an earlier session, change **Date and start time** above **Finish workout**.

Dates in the future are not accepted. Levels, personal bests and streaks are worked out again after a change.

## Keep your data safe

- Your workouts exist only on your phone. Deleting the app deletes them.
- Go to **Hero, Settings (top right), Back up** now and then, and save the file to Files or iCloud Drive.
- Keep the same web address. A new address starts with an empty app, so back up first and restore there.
- To change phones, install the app on the new phone and use **Restore a backup**.

## How levels work

| You do | You earn |
|---|---|
| Tick a working set | 10 XP for the main muscle, 5 XP for each helper muscle |
| Tick a cardio set | 2 XP per minute for Cardio, and 1 XP per 2 minutes for each helper muscle |
| Beat a personal best | 20 XP extra for the main muscle or Cardio, at most once per exercise per workout. Cardio bests are your longest time and longest distance in one set |
| Tick a warm-up set | Nothing |

- Each muscle level, and the Cardio level, costs 20 XP more than the one before, starting at 60 XP.
- Your hero level uses all muscle and Cardio XP combined, and each level costs four times as much.
- Plate colours mark every level: white 1, green 5, yellow 10, blue 18, red 28.
- Your class comes from whatever has the most XP, and Cardio makes you a Pathfinder. You become an All-Rounder when you train every muscle and nothing has more than 16% of your XP.
- XP is always recalculated from your workouts, so editing or deleting one corrects your levels.
- Personal bests for weight exercises use an estimated one-rep max: weight × (1 + reps ÷ 30). Very high reps make it less accurate.

## Limits

- The rest timer beeps only while the app is open on screen. If you lock the phone or switch apps, it shows the correct time when you return, but it can't alert you. Silent mode may also mute the beep.
- It does not connect to Apple Health or Apple Watch.

## Changing the app

After changing any file, raise the number in `VERSION` at the top of `sw.js`, set `APP_VERSION` at the top of `app.js` to the same number, and upload the changed files. Open the app while online, close it fully, then open it again to get the update. Your workouts stay in place. The version you're running is shown at the top of the Hero tab.

| File | Contains |
|---|---|
| `core.js` | Exercises, templates, XP and level rules |
| `app.js` | Screens and saving |
| `app.css` | Appearance |
| `sw.js` | Offline support |
