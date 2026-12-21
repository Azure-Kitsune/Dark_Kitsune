# Dark_Kitsune

Open index.html directly for solo or two players sharing a keyboard.

## LAN race for 2–10 players

1. On one Windows computer, run Host.cmd and keep its window open. The launcher uses installed Node.js or the local .runtime copy. Fresh clones need Node.js 22 or newer. Other systems can run node server.cjs.
2. Open http://localhost:8080 on the host. Other players open the printed LAN address for the shared Wi-Fi or Ethernet network. Each browser tab takes one spot.
3. Choose Multiplayer on each device. Wait until everyone joins, then click Start race. Anyone in the lobby can start the countdown.
4. Follow the white arrow above your fox. Move with WASD or arrow keys. Clear level 10 first to win. After six seconds the lobby resets.
5. Click Leave to free a spot. Disconnected players time out after 10 seconds. Closing the host window ends the room.

The server listens on all IPv4 interfaces on port 8080. Use a trusted private network. Anyone who can reach the server can join. There are no accounts or saved scores.

Run node test.cjs for the ten-client server test.

Choose Easy (10 minutes), OK (5 minutes), Extreme (3 minutes), Hacker (3 minutes with two AI fruit thieves), or Impossible (2 minutes with thieves moving at triple Hacker speed). Both AI modes give each player 500 HP and deduct 10 HP per AI touch. The player who starts a LAN race sets the difficulty for everyone. Local play starts the clock on first movement and pauses it with Escape. LAN play starts the clock after the countdown. At timeout, level ranks first, then current points. Equal leaders draw.


In Hacker, one thief targets high-value fruit while the other cuts off the leading player. They accelerate each level. Run node simulate.cjs 100 for a simulated solo benchmark. Results represent one automated strategy.
Choose a background in the menu. Preview arena hides the menu so you can compare scenes. Each browser tab remembers its own selection. Shared-keyboard players share one background.
