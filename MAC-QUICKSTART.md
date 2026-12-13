# Family Kart • First race on Apple silicon

Use four iPhones for family races or start on the keyboard by yourself. Your Mac runs the game. The Android TV mirrors the Mac display over HDMI. Start on the short Snow Circuit test loop. It works over a trusted private Wi-Fi network even when the internet is down.

## Start the game

1. Extract the ZIP in Finder. Keep everything together in the Family Kart folder.
2. Plug the Mac into power and connect the TV by HDMI. In System Settings → Displays, mirror the Mac to the TV. Choose 1080p and the TV’s Game mode if available.
3. Connect all four iPhones and the Mac to the same private Wi-Fi. Avoid guest networks that isolate devices.
4. Double-click “Start Family Kart.command”. The launcher uses a bundled Apple silicon Node runtime and opens Chrome or your default browser. Leave Terminal running. If macOS asks, allow local network access and incoming connections for this game on your trusted network.
5. If the browser does not open, open the laptop URL printed in Terminal on your Mac. Use a current browser with hardware acceleration and WebGL 2. Keep the game tab in front.

## Play now on your own

Select **Single player**, pick a track, difficulty and driver, then choose **Start solo**. For the full tour, begin with Rosemary Run. Steer with ← and → or A and D. Release as the corner meter turns gold for a boost. Space brakes and X uses an item. Try **Difficulty** after the finish to adjust the three rivals. To play solo by phone, join one phone before choosing **Single player**. Select **Done**, tap Ready on that phone, then start on the Mac.

Music is on by default. Select the TV as the Mac sound output for HDMI. Use the speaker icon for full mute or turn Music off in setup to hear only effects.

## Join and drive

Scan the TV’s QR code with each iPhone camera and open it in Safari. For manual entry, use the join address and room code shown by the host’s network control. On your phone the address must use the Mac’s Wi-Fi IP. The 127.0.0.1 address only works on the Mac.

Each player matches their number and symbol to the TV, tests steering, then taps Ready. Start the race on the Mac. The kart accelerates automatically. Hold left or right to steer and hold Brake to slow down. Keep Safari visible on every phone.

After the finish, select Race again. Each phone readies up again without scanning. Use Change players for a new room. To stop the server, select its Terminal window and press Control+C.

For a four-camera rehearsal, choose Test drive before any phone connects. Use the left and right arrow keys to steer and Space to brake. The other three karts are computer opponents, except in the solo Time trial. Pick a driver in Garage to test drive as someone else. Press S in a keyboard race to switch between your own camera and all four. Escape returns to the lobby.

## Troubleshooting

• If the QR code points to the wrong interface, choose the Mac’s Wi-Fi address in the host’s network panel. Compare it with System Settings → Wi-Fi → Details → TCP/IP. A VPN or Ethernet connection can add extra choices. After a network change, restart the server and rescan.

• If a phone locks mid-race, return to the original Safari tab, release all controls and tap Ready. Resume on the Mac. Keep the phone on the same Wi-Fi. After the grace period the host can retire a missing driver.

• A paused game after switching windows is expected. Return to the host tab and resume. For display lag, compare the Mac screen with the TV, enable TV Game mode and try a lower 3D resolution in Test metrics.

• If macOS cannot open the unsigned launcher, leave macOS protections enabled. With an existing trusted Node.js 22+ installation, open Terminal in the extracted Family Kart folder and run the following command.

    node dist/server.mjs

  Then open http://127.0.0.1:3000 on the Mac. If port 3000 is occupied, stop the old server or use PORT=3001 node dist/server.mjs and open the printed address. All runtime packages and browser assets are included.

## The four-phone test

Use the K05 Proof rows in Test sheets/Physical-tests.csv. Run three full races, including one with a locked phone and one with a driver half a lap behind. Test a fifth device without giving up a driver’s slot. Save the host test log before reloading. Collect at least 180 seconds of active four-phone race time across runs for the frame test.

For touch latency, film the phone and TV together at 120 fps or faster with a separate camera. Use Test sheets/Latency-samples.csv for 20 touches per phone. Calculate delay in milliseconds as 1,000 × (TV response frame minus first contact frame) divided by capture fps. The 19th fastest of 20 should be at most 150 ms on each phone. Browser frame timing alone cannot measure this delay.

This prototype uses local HTTP and WebSockets. Keep it on a trusted network. Close the server after playing. The local build contains no family addresses, real-world route coordinates or street photographs. The simplified circuit shape and landmark names may identify the neighborhood.

## Try the extras after the baseline

Select the **Snow Circuit** button beside Test drive to open race setup. Changing the course keeps the same room. All players tap Ready again. See Play guide.txt for kart selection, music, driving tips, tournaments, balloon battles, solo time trials and instant replay.

• **Rosemary Run** is a compressed 1.31 km course. The grid is beside a stylized home, followed by the sports park and school. Landmarks, turns and the start location are approximations. Pass through the red parcels, then tap the gift button on the phone or press X as the keyboard driver. Dash adds speed. Swap can borrow a nearby leader’s Dash. Catch-up helps a driver who reaches a shared gate at least six seconds behind. Brake cancels a boost. The five street hazards slow just the drivers in their lane.

• **TV director & phone views** gives each driver a chase camera and shows a rotating TV broadcast. Choose the option before pairing, or press V on the Mac to switch views. The phone’s Controls button hides its camera locally. If a phone has trouble rendering, press V on the Mac to return to split-screen for everyone. Keep this option off for the baseline. For keyboard practice, use split-screen TV so the camera stays with your driver. Switching to the director in a live local race pauses to prepare the cameras.

• **Open Track Studio** starts a local editor. See Track Studio.txt in the game folder. You can open a separate private project there, preview it and select Send to game. The editor’s optional address search and street background use an internet connection. Search sends your query to Photon. Map tiles reveal the visible area to OpenStreetMap. Playing a track never needs that map service. A studio race includes the markers and hazards you placed. All courses except Snow Circuit include six rows of gifts.

## Check the measurements

The Test metrics button looks like a bar chart. Save its log before changing tracks, changing players or refreshing the game. See docs/EVIDENCE.md for the included offline calculator. Use the same display and resolution throughout a measurement. A frame log covers only four-player Snow Circuit split-screen sessions. Keyboard driving and the broadcast do not count.
