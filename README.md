# Sofa Grand Prix

![Five animal drivers race towards you on a neon road](pictures/cover.png)

A split-screen kart racer for one PC in the look of late-90s console games. Android phones are the controllers: players scan a code, and their phone turns into a joystick with pedals. 1 to 4 players, computer drivers fill the grid to 6.

## Start

Double-click `start.bat`. It uses the finished app in `dist` if there is one, otherwise it needs [Node.js](https://nodejs.org) and sets everything up on the first start.

The game opens in fullscreen. Phones must be on the same Wi-Fi as the PC.

1. Scan the code on the screen with the phone's camera.
2. Enter a name, pick a colour and tap **Join race**.
3. The first player picks a mode, a map and the kart on their phone (or anyone on the PC) and taps the yellow button. Anyone else can take over with **Let me choose and start**.

![Riding a rocket, the harbour, and four players in split screen](pictures/gameplay.gif)

## Karts

| | |
|---|---|
| Beginner | Easy to steer |
| Pro | About 10% faster, slides more |
| Expert | Formula car, over 20% faster. Needs the most room in bends and loses the most beside the road |

The first player, or anyone on the PC, sets the kart for everyone. Switch off **Same for all** on the phone (or choose **Each picks their own** on the PC), and every player picks a kart on their own phone. It can be changed between races. Computer drivers use the same karts as the players.

## Show it on a TV

Open the address from the lobby, ending in `/tv`, in the TV's web browser, for example `192.168.0.20:7064/tv`. Press OK on the remote for full screen and sound; the PC is silent while a TV plays the sound. The picture arrives about a tenth of a second late, plus what the TV itself adds, so switch on the TV's game mode. The PC must stay on, and up to 4 TVs can watch.

If the TV has no browser or it cannot show the game, press Windows + K on the PC to send the screen to the TV, or use an HDMI cable.

## Modes and maps

There are 16 maps in 4 cups:

| Cup | Maps |
|---|---|
| Classic | Sunny Valley, Coral Beach, Frost Peak, Neon Nebula |
| Wild | Red Canyon, Jungle Temple, Lava Fortress, Spooky Woods |
| World | Midnight City, Cargo Harbour, Golden Farm, Blossom Garden |
| Dream | Candy Hills, Sunken Reef, Cloud Castle, Crystal Cave |

- **Single race:** 3 laps on one map.
- **Championship:** the 4 maps of a cup in a row. Places 1 to 6 earn 10, 7, 5, 3, 2 and 1 points. The ranking is shown after every race, and the last one ends with a winner ceremony, where the champion does burnouts on the podium. The leader starts each race from the back. A player whose phone drops out keeps their points; the computer drives until the phone is back.

After a race, the first player can go on or return to the lobby from the phone. During a championship the lobby button needs a second tap, because it ends the championship.

## Controls

| | Phone | Keyboard (press K in the lobby) |
|---|---|---|
| Steer | Thumb anywhere on the left half | Left / Right |
| Accelerate | Gas | Up |
| Brake, reverse | Brake | Down |
| Drift | Slide from Gas to Drift and hold | Hold X |
| Use item | Slide up from Gas to Item | Space |

Gas, Drift and Item are one block: the kart keeps accelerating wherever your thumb is on it.

**Mini-turbo:** hold Drift through the bend. When the sparks turn blue, then orange, let go for a boost. The screen says "Mini-turbo!".

**Rocket start:** press Gas just before "GO!", not earlier.

**On the PC:** in the lobby, the arrow keys choose mode and map. Enter starts and moves on, Esc opens the menu, F11 leaves fullscreen, 1 to 3 set the kart and 4 lets each player pick. M switches the music, N changes the engine sound: normal, loud, off, quiet. The lobby shows both settings.

| Item | Effect |
|---|---|
| Lightning | Speed boost |
| Rocket | Chases the kart ahead |
| Oil | Drops behind you; whoever hits it spins |
| Shield | Blocks one hit for 8 seconds |
| Ram | 7 seconds of ramming: karts you touch spin out, and each hit gives you a short boost |
| Monster truck | 8 seconds on giant wheels: flattens other karts and does not slow down on grass, sand or snow |
| Rocket ride | Sit on a big rocket for 4.5 seconds: very fast, and nothing can stop you |

## On the track

| | Effect |
|---|---|
| Boost pad (yellow arrows) | Short turbo, on every map |
| Ramp | A jump; landing from a real one gives a boost. On Neon Nebula, Sunken Reef and Cloud Castle you fly further |
| Mud (Sunny Valley, Jungle Temple, Golden Farm), sand pit (Coral Beach, Red Canyon, Cargo Harbour) | Slows you down, except with a boost or as a monster truck |
| Ice (Frost Peak, Midnight City, Crystal Cave) | Little grip |

The first three maps have only these and are the easy ones. All others have machines of their own:

| Map | Watch out for |
|---|---|
| Neon Nebula | Meteors, a spinning satellite, a warp portal, a gravity lift |
| Red Canyon | A train, falling rocks, a circus cannon that shoots you along the road |
| Jungle Temple | Rolling stone balls, swinging trunks, sliding temple doors, bouncy mushrooms |
| Lava Fortress | Stone fists, eruptions, leaping fireballs |
| Spooky Woods | Swinging axes, ghosts, a stretch where the lights go out |
| Midnight City | Crossing taxis, a tram, steam that lifts you |
| Cargo Harbour | Cranes that drop containers, one you can jump through, a conveyor belt, a pirate cannon |
| Golden Farm | A tractor, hens, a windmill, hay bales to smash (one is golden) |
| Blossom Garden | Sliding paper doors, jumping koi, a dragon |
| Candy Hills | Jelly to bounce on, a turning candy cane, gumdrops |
| Sunken Reef | Bubbles that lift you, a current, a swinging anchor |
| Cloud Castle | Bouncy clouds, gusts of wind, lightning |
| Crystal Cave | Falling stalactites, a mirror that warps you, crystals you bounce off |

Every map has its own music and background sounds.

A lap is about 2.5 to 2.7 km. A race takes 3 to 4 minutes, depending on the kart, and a championship 15 to 20. The winner of a race celebrates with a burnout.

## If a phone cannot open the page

- **Windows Firewall:** Windows asks on the first start whether the app may use the network. The question can be hidden behind the game, so press F11 to look. Allow it for private networks.
- **Wrong address:** if the PC has several network connections, the lobby lists the others. Click one to change the code.
- **Guest Wi-Fi** often stops devices from reaching each other. Use the main network.

The phone sends its steering straight to the PC as well as through the web server, so a short hiccup on one way does no harm. If nothing arrives for half a second, the computer steers and the screen says so; the phone takes the kart back by itself once it is reachable again. Someone who joins again under the same name, even in another browser, gets the old place back. `%APPDATA%\Sofa Grand Prix\connections.log` lists when and why phones were lost since the last start of the game, including short gaps.

If one phone keeps having gaps, connect it to the 5 GHz Wi-Fi and switch off **Wi-Fi scanning** in its location settings.

## Development

```
npm start          run the app (npm start -- --window for a window)
npm test           run the tests
npm run build      create dist/Sofa Grand Prix-win32-x64/Sofa Grand Prix.exe
                   and a zip of it to upload. Raise the version in package.json first.
```

After changing the code, build again: `start.bat` prefers the app in `dist`.

To sign the build, put the certificate into the Windows certificate store (Certum's SimplySign Desktop does this when you log in), then:

```
$env:SIGN_THUMBPRINT = "<thumbprint of the certificate>"
npm run build
```

Unsigned builds do not start on Windows 11 PCs with Smart App Control.

- `pictures/` cover, screenshots and logo
- `.github/FUNDING.yml` and `public/host/support.svg` hold the PayPal link
- `app/` desktop window, `server/` web server and message relay
- `public/game/` rules, physics, items and computer drivers, without graphics
- `public/host/` game screen, `public/pad/` phone page, `public/tv/` TV page
- `public/game/karts.js` holds the karts, `public/host/tunes.js` and `public/host/songs/` the music
- `public/game/trackData.js` and `public/game/maps/` hold the tracks, `public/game/machines.js` the rules of the machines on them, `public/host/machines/` how those look, `public/host/themes/` how each one looks
- `LINES` in `public/host/stage.js` sets the picture resolution
- The port is 7064, or the next free one. Set `PORT` to change it.

## Support

The game is free. If you enjoy it, you can support it with [PayPal](https://paypal.me/Shad0wjump3r).

## Licence

Copyright (C) 2026 Shad0wjump3r

Sofa Grand Prix is free software under the [GNU General Public License, version 3](LICENSE). You may use, change and share it. If you share it or a changed version, you must pass on the source code under the same licence. It comes without any warranty.

As an additional permission under section 7 of the licence, you may distribute the game together with Electron and the files that Electron brings along, including Microsoft's graphics libraries. Their own licences apply to those files.

The game was made with the help of generative AI. This includes code, graphics, sound and text.
