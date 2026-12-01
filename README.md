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

## Program and Train

- **Program is your plan.** Choose the exercises for each day and set targets for sets, reps and rest. You can also start a workout from a day's page.
- **Train is your log.** Start a day, enter the weights and reps you actually do, and tick off each set.
- **Changing exercises during a workout:** adding or removing one in Train changes only that workout. When you finish, the app offers to update your plan with exercises you added and did, or removed. Skipped exercises stay in the plan. If you change it in Program, the change applies the next time you start that day. When you add an exercise to the day you're training, you can add it to the current workout too.
- **Empty workouts:** when you finish one, you can save its exercises as a program day.

## Change a workout's date

- **Saved workout:** go to History, open the workout, then tap **Edit date or sets**.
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

After changing any file, raise the number in `VERSION` at the top of `sw.js` and upload the changed files. Open the app while online, close it fully, then open it again to get the update. Your workouts stay in place.

| File | Contains |
|---|---|
| `core.js` | Exercises, templates, XP and level rules |
| `app.js` | Screens and saving |
| `app.css` | Appearance |
| `sw.js` | Offline support |
