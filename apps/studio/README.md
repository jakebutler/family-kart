# Track Studio

Choose **Race setup → Open Track Studio** on the host computer, or open `/studio/` on the same local server. The sample circuit is fictional. The latest draft saves to this browser and origin whenever an edit finishes.

## Edit a family circuit

Choose **Open a family circuit** to edit a copy of Rosemary Run, Japantown Dash, Citrus Crossing, Jetstream Junction, Evergreen Rally or Retro Row. The original remains available in the menu. These copies have local geometry and no geographic center. The game compresses distances for racing. To see the geographic version, use **Open** with the matching private project. Studio asks before replacing an edited draft. Use **Save** to keep a separate file.

The local server supports **Map position → Find a US location**. Pressing **Search** sends the typed query to Photon by komoot. Search results come from OpenStreetMap. Choose a result, check the approximate coordinates and select **Move circuit here**. This moves the map anchor without changing the circuit shape. Street tiles stay off until you enable them separately. You can always enter coordinates offline. The remote relay disables search and street tiles.

## Build a circuit

1. Choose **New** for an empty grid. If you want to trace streets, set the latitude and longitude under **Map position**, choose **Move circuit here**, then enable **Show OpenStreetMap streets**. This optional layer sends the visible map area to OpenStreetMap. The editor starts offline and switches back to the grid on a tile error.
2. Choose **Road** and click the start, then add widely spaced pins in race order. The final pin connects back automatically. Click an existing road to insert a pin. Drag a pin to move it, select it to change the start, or press Delete to remove it. Use **Pan**, the mouse wheel, zoom controls and **Fit circuit** to navigate.
3. Adjust smoothing and direction. The yellow arrows indicate travel, the flag marks start and finish, and gates 1–3 sit at quarter-lap intervals. Follow the validation message if the route overlaps or a bend is too tight.
4. Place named **Landmarks** at least 8 m from the road centerline. Place **Hazards** in a lane at least 12 m from the flag. Choose each object's type in the inspector. The course object list centers an existing object for editing.
5. Choose **Preview** to hide road pins, then **Send to game** to open a fresh race room. Pair phones with the new room code. The most recently sent circuit is also available as **Studio track** in Race setup on this browser.

## Move a track to another computer

| Action          | Contents                                                                                                                                                                                  |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Save**        | A private `*.private.json` project with editable pins, names and the map position. Save before switching projects to keep multiple tracks.                                                |
| **Export race** | A portable `*.race.json` with gameplay geometry, editable local pins, hazards and names. The geographic center is removed. Names and the shape of the road can still reveal a real place. |
| **Open**        | A saved project, a Studio race export or one closed GeoJSON LineString in WGS84 longitude/latitude order. Open the exported race and choose **Send to game** on the other computer.       |

The fixed road width is 10 m. Routes support 80 m to 6 km, up to 500 road pins, 100 landmarks and 50 hazards. GeoJSON import accepts a bare line, a Feature or a single-feature FeatureCollection. The first and last coordinates must be within 1 m. Short survey segments are simplified. Geographic projection uses a local approximation for neighborhood-scale courses.
