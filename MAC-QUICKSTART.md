# Family Kart • First race on Apple silicon

Use four iPhones for family races or start on the keyboard by yourself. Your Mac runs the game. The Android TV mirrors the Mac display over HDMI. It works over a trusted private Wi-Fi network even when the internet is down.

## Start the game

1. Extract the ZIP in Finder. Keep everything together in the Family Kart folder.
2. Plug the Mac into power and connect the TV by HDMI. In System Settings → Displays, mirror the Mac to the TV. Choose 1080p and the TV’s Game mode if available.
3. Connect all four iPhones and the Mac to the same private Wi-Fi. Avoid guest networks that isolate devices.
4. Double-click “Start Family Kart.command”. The launcher uses a bundled Apple silicon Node runtime and opens Chrome or your default browser. Leave Terminal running. If macOS asks, allow local network access and incoming connections for this game on your trusted network.
5. If the browser does not open, open the laptop URL printed in Terminal on your Mac. Use a current browser with hardware acceleration and WebGL 2. Keep the game tab in front.

## Before the family wakes up

1. Plug in the Mac, connect the TV, start the game and check that the TV plays sound.
2. Race once with every phone you will use. Phones on low power mode draw a simpler picture and may stutter, so charge them.
3. Leave **Family** on as the level. It steers along for everybody, so even the youngest gets round. For more of a challenge pick **Standard**. There, only the phones with **Steering help** switched on in their **Settings** get help.
4. In December the courses, drivers and gifts dress up for Christmas by themselves.

If you play over the internet instead, open the page a few minutes early: a free Render service needs about a minute to wake.

## Play now on your own

Select **Single player**, pick one of the six Grand Prix courses, a level and a driver, then choose **Start solo**. Hold ↑ or W for gas, steer with ← and → or A and D, brake with ↓ or Space and use an item with X. In the air and under water, release ↑ and press it again to climb, or hold ↓ to dive. Press H for steering help. To play solo by phone, join one phone before choosing **Single player**. Select **Done**, then tap Ready on that phone.

Music is on by default. Select the TV as the Mac sound output for HDMI. If the TV says **Press any key for sound**, press a key on the Mac once. Use the speaker icon for full mute.

## Join and drive

Scan the TV’s QR code with each iPhone camera and open it in Safari. For manual entry, use the join address and room code shown by the host’s network control. On your phone the address must use the Mac’s Wi-Fi IP. The 127.0.0.1 address only works on the Mac.

Each player picks a driver and taps **Let’s go!** Once every phone is ready, the race starts by itself. The kart accelerates automatically. Slide the stick to steer, and push it up or down to climb or dive in the air and under water. **ITEM** and **BRAKE** are under the other thumb. Keep Safari visible on every phone.

After the finish, everyone taps Ready for the next race without scanning again. Use Change players for a new room. For a whole evening pick **Grand Prix Cup** as the mode: three races, or all six in the Grand Tour. To stop the server, select its Terminal window and press Control+C.

Press S in a keyboard race to switch between your own camera and all four. Escape returns to the lobby. The play guide has everything else: items, levels, cups, time trials and balloon battles.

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

Select the button with the course name in the lobby to open race setup. Changing the course keeps the same room. See Play guide.txt for the items, driving tips, cups, balloon battles and time trials.

• **Six Grand Prix courses**: Snoqualmie, Lindsay, San Francisco, Long Beach, El Segundo and Murrieta. Three laps each, about three minutes a race. The light changes from lap to lap, and the last one is at night.

• **TV director & phone views** gives each driver a chase camera and shows a rotating TV broadcast. Choose the option before pairing, or press V on the Mac to switch views. The phone’s Controls button hides its camera locally. If a phone has trouble rendering, press V on the Mac to return to split-screen for everyone. Keep this option off for the baseline. Switching to the director in a live local race pauses to prepare the cameras.

• **Open Track Studio** starts a local editor. See Track Studio.txt in the game folder. You can open a separate private project there, preview it and select Send to game. The editor’s optional address search and street background use an internet connection. Search sends your query to Photon. Map tiles reveal the visible area to OpenStreetMap. Playing a track never needs that map service.

## Check the measurements

The Test metrics button looks like a bar chart. Save its log before changing tracks, changing players or refreshing the game. See docs/EVIDENCE.md for the included offline calculator. Use the same display and resolution throughout a measurement. A frame log covers only four-player Snow Circuit split-screen sessions. Keyboard driving and the broadcast do not count.
