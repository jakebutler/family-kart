# K05 • Check a four-iPhone rehearsal

This local calculator reads the host log and camera measurements. It prints results in Terminal, leaves the files untouched and sends nothing over the network. Plan to fill out the **K05 Proof** rows of `Physical-tests.csv` yourself.

## Capture one test

1. **Prepare the room.** Use the powered Mac, HDMI, Android TV in Game mode and four separate iPhones in Safari on the same private Wi-Fi. Keep the LAN running while testing without upstream internet. Note the date, build, equipment, OS and browser versions, resolution, 3D scale, network and TV settings. Keep each test separate.
2. **Record frame timing (F4).** Start with a fresh host tab. Run four-player races with the same settings. Choose **Race again** between races. Reloading or changing players clears the log. After at least 180 seconds of active racing, open **Test metrics** on the Mac and select **Save test log**. Keep the latest `family-kart-test.json`. It already includes earlier races in that tab. Leave a few seconds of margin because the display rounds time.
3. **Film steering (F3).** While all four drivers are active, use a separate camera at 120 fps or faster. Frame one thumb and its TV panel together. Capture 20 distinct steering taps for each phone, returning to neutral between taps. Count from the first frame of contact to the first frame with a visible kart turn. Use the original capture rate, even if slow-motion playback is 30 fps.
4. **Save your measurements.** Copy `Test sheets/Latency-samples.csv` to Downloads. Keep the device and sample numbers. Enter capture fps, contact frame and visible turn frame on each row. If you fill in Build, use the exact build from the log. Export as comma-separated UTF-8 CSV with the original header. Calculated cells and notes are ignored.

## Run on the Mac

Open Terminal in the extracted **Family Kart** folder. For example, type `cd` followed by a space, drag the folder into Terminal, then press Return. Adjust the two paths if the browser renamed a download.

```sh
./runtime/node tools/evidence.mjs "$HOME/Downloads/family-kart-test.json" "$HOME/Downloads/Latency-samples.csv"
```

The default is review only. Use `-` in place of either missing file to check the other. When you have verified both files came from the same real four-iPhone test, run the following command.

```sh
./runtime/node tools/evidence.mjs --physical "$HOME/Downloads/family-kart-test.json" "$HOME/Downloads/Latency-samples.csv"
```

From the source checkout, use Node 22 or later and substitute `node` for `./runtime/node`. Run `node tools/evidence.mjs --help` for syntax.

## Read the numbers

- **F3** uses 1,000 × (turn frame − contact frame) ÷ capture fps. For each phone separately, the 19th fastest of 20 must be ≤150 ms. At 120 fps that is 18 frames. Missing or partial samples are listed by number. Record a fresh measurement for each gap.
- **F4** uses every raw frame interval in the export. Sorted from fastest to slowest, the interval at rank ⌈0.95 × count⌉ must be ≤33.4 ms. The worst must be ≤250 ms. The calculator compares raw values before rounding and checks that the summary agrees. Short sessions need more time in the same tab. If settings change, start a fresh test.
- **Exit code 0** means the operator confirmed the setup and the numbers meet both targets. **1** means review only, incomplete evidence, an automated recording or a missed target. **2** means a file or command problem. Re-export inconsistent files from the originals. Browser logs alone cannot identify real devices. Keep scripted results separate.

## Check the remaining rows by hand

| Row | What to observe                                                                                                                                                                                             |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | From QR display to four ready in ≤120 s. Use manual entry once. Each player finds and steers their kart within 30 s of joining. A fifth player is refused.                                                  |
| F2  | Separate drivers by half a lap. Test steering, brake, release, cancelled touch and rotation. Check that each kart responds only to its driver and panels stay put when someone finishes.                    |
| F5  | Lock a phone while turning, then test loss of Wi-Fi separately. Held input stops within 500 ms. Another player cannot take the seat. Reconnect the original phone. In another run, retire a missing player. |
| F6  | Complete three consecutive races. Reach each new countdown within 30 s from results, without rescanning, stuck controls, duplicate results or crashes.                                                      |

Enter the actual measurements, observations and evidence locations in your worksheet. Leave skipped checks unmeasured. Only the person who ran the physical rehearsal can close K05.
