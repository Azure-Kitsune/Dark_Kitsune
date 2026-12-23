# Dark_Kitsune

Open index.html directly for solo or two players sharing a keyboard.

Tydzy is a glowing cyan fruit with two orbiting rings. Each opening fruit and respawn has a 1 in 100,000 chance (0.001%) to be Tydzy. Collect it to finish the current level instantly, including level 10. It does not restore HP.

## Skin shop

Earn Kitsune Tokens with Mythical (1), Legendary (2), God (3), Haker (6) and Tydzy (12) fruit. Select Skin shop on the character screen, choose a skin and confirm the purchase to equip it. The current browser stores separate balances and permanent unlocks for P1 and P2. Solo and LAN use P1. Clearing browser storage removes this progress.

## LAN race for 2–10 players

1. On one Windows computer, run Host.cmd and keep its window open. The launcher uses installed Node.js or the local .runtime copy. Fresh clones need Node.js 22 or newer. Other systems can run node server.cjs.
2. Open http://localhost:8080 on the host. Other players open the printed LAN address for the shared Wi-Fi or Ethernet network. Each browser tab takes one spot.
3. Choose Multiplayer on each device. A player with the private code can select Admin, unlock the controls and select Start race.

### Owner controls

Equip an admin skin once on localhost to remember it in that browser for up to a year. Player 1 can switch back to it in the Original collection. Equip Original skin in the admin panel to forget it. Clearing cookies or replacing the owner code also revokes the saved skin. Other controls still require the private code after a reload.

Double-click Admin.cmd under the Windows account running the server. Keep the code private. All players can open Admin or press F8 in a race or lobby. The server checks the code for each admin command. Use localhost or a trusted private network because the game uses unencrypted HTTP. Close hides the panel. Use Lock controls or reload to sign out. The code lives in %LOCALAPPDATA%\.dark-kitsune\owner.txt. Anyone sharing this Windows account can read it. To replace it, rename that file and run Admin.cmd again.

Spawn fruit replaces a random-position fruit, Give me tokens credits P1, and Add seconds extends the clock. In LAN mode the host can also start a race, end it without declaring a winner, or disconnect a player. A kicked player can join again. Local saves remain editable on each computer.
4. Follow the white arrow above your fox. Move with WASD or arrow keys. Clear level 10 first to win. After six seconds the lobby resets.
5. Click Leave to free a spot. Disconnected players time out after 10 seconds. Closing the host window ends the room.

The server listens on all IPv4 interfaces on port 8080. Use a trusted private network. Anyone who can reach the server can join. There are no accounts or saved scores.

Run node test.cjs for the ten-client server test.

Choose Easy (10 minutes), OK (5 minutes), Extreme (3 minutes), Hacker (3 minutes with two AI fruit thieves), Impossible (2 minutes), or Nearly Impossible (1 minute). Impossible has triple-speed thieves. Nearly Impossible has no AI and uses standard Tydzy odds. Both AI modes give each player 500 HP and deduct 10 HP per AI touch. The player who starts a LAN race sets the difficulty for everyone. Local play starts the clock on first movement and pauses it with Escape. LAN play starts the clock after the countdown.

Clear 10 levels before time runs out to finish one difficulty. Complete Easy, OK, Extreme, Hacker, Impossible and Nearly Impossible to win the six-round challenge. Repeating a difficulty counts only once. Progress is saved in the current browser tab separately for solo, shared keyboard and LAN play. You start each run with 500 HP. Damage carries across all levels and difficulties. Fruit, skins and restarting a round never restore health. At zero HP you sit out the rest of the race. Death or a timeout resets the run. In multiplayer only the first player to finish earns the round.


In both AI modes, one thief targets high-value fruit while the other cuts off the leading player. They accelerate each level. Impossible adds a 0.68-second pause after each theft to give players a chance to collect fruit between sprints.

Impossible targets a 1% solo clear rate in simulation. Run `node simulate.cjs 2200 Impossible 92861` to run the benchmark. It cycles through all 25 skins and uses one automated strategy that picks a direction every 150 milliseconds. The result measures simulated attempts, not the percentage of human players who can win.
Choose a background in the menu. Preview arena hides the menu so you can compare scenes. Each browser tab remembers its own selection. Shared-keyboard players share one background.
