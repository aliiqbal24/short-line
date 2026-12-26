# Short Line

**A model railway for the kitchen table.** Tell someone dinner is ready by sending a tiny mail train between screens. Take away the middle screen and the return trip gets shorter.

[Watch the film · 94 s](https://aliiqbal24.github.io/short-line/demo.mp4) · [Try the browser model](https://aliiqbal24.github.io/short-line/) · [Cold boot to reply · 54 s](https://aliiqbal24.github.io/short-line/boot.mp4) · [English captions](proof/Short-Line.srt)

![A red mail train in Copper Hill](railway.jpg)

## What happened when I closed the middle screen

I ran Short Line on **Admiral OS x86 in a QEMU/KVM virtual machine** on one PC. The first successful health check came 13.02 seconds after launch. Three isolated Chromium sessions joined the same line. After the first delivery I closed Copper Hill. The other two stations saw the timetable change 12.28 seconds later.

| Letter | Route | Time on the rails |
|---|---|---:|
| Noodles are ready! | Juniper → Copper Hill → Snowcap | 7.8 s |
| Save me a bowl! | Snowcap → Juniper | 3.9 s |

Those are the transit times assigned by the service. Each dispatch also has a 0.9 second departure delay. The [continuous test](https://aliiqbal24.github.io/short-line/boot.mp4) shows the console, the browsers and the timeline together. The [test notes](proof/) include the two recording logs, build details and instructions for repeating the run. No physical Pi, cloud enrollment or multi-device fleet was used.

The [web preview](https://aliiqbal24.github.io/short-line/) reuses the canvas artwork and models two journeys in a single page. It skips the wait for a disconnected station. To try the actual server, use the command below.

## Give it a minute

Run `python3 preview.py` with Python 3.11 or newer. It opens three independent stations in one browser on your machine. There are no third-party Python packages, accounts or downloads. The preview binds only to loopback. Close the terminal process to stop the service.

1. In Juniper, address a letter to Snowcap. Try “Noodles are ready!” and choose **Dispatch**.
2. Watch the envelope cross Copper Hill. The middle station sees the train pass. The note becomes available only at its destination, after arrival.
3. Choose **Open letter** at Snowcap and send a reply. To try a disconnection, open the root page in three separate tabs, join the same line and close the middle tab. Wait 12 seconds for its lease to expire. The return train will now skip Copper Hill.

## Put the railway on a device

The [Admiral Holiday Pi Bake Off](https://admrl.co/holiday-pi-bake-off) inspired this project. Short Line is designed as one small service on a Pi or x86 device. Up to six screens share a line over the local network. A screen needs a browser and a route to the device.

For an existing Admiral device on a trusted network, follow the [official Compose guide](https://docs.admrl.co/core-concepts/docker-compose/).

1. Use a dedicated test device. In the dashboard choose a new configuration and import the **entire** `docker-compose.yml`. Review the generated service, five text configs and port 8462 before applying. Assigning a configuration replaces the device's current workload.
2. This configuration pulls the official multi-architecture `python:3.13-alpine` image. It mounts exactly the same five text files the Dockerfile copies. It needs config-file, process-user and health-check support on the target agent. No custom image registry or runtime package downloads are required. After deployment verify the service reports healthy.
3. Open `http://DEVICE-IP:8462/` on your first screen. Share its five-character line code with the other screens. Open the same address there and choose **Join** with the code. Line up screens by station number. Keep the pages visible.
4. For a single-screen replay, append `?tour` to the URL. To check the process separately, open `/health`. The expected JSON has a true `ready` field.

The [local Admiral workflow](https://docs.admrl.co/getting-started/build-from-compose/) can also check the supplied configuration with `admrl build --check` before any provisioning. The supplied board profile is x86. Set `board: rpi` in a separate working copy for the corresponding Pi image. Keep machine-specific build or provisioning files out of the repository.

## How the handoff works

The server issues a monotonic departure time, a station order and 3.9 seconds per leg. A browser estimates clock offset at the midpoint of each fast round trip. It positions the engine from elapsed time, so a slow frame cannot delay the other screens. The adjacent canvas draws the same train one screen width away. For the cleanest crossings use displays with similar sizes and align the rails. Reduced-motion mode shows a discrete station change.

The server serializes dispatch under a lock. Each line has one train. Only the addressed station's current session can collect the note. State polls carry route metadata, never letter text. A late join cannot collect a previous occupant's letter. A vanished intermediate station drops out of future journeys. A vanished destination results in a missed delivery. A server restart clears all lines.

**Privacy.** Keep this on a trusted LAN. HTTP is unencrypted. A join code is a convenience. Use only casual messages. The server keeps an uncollected note in memory until collection, destination loss, or 45 seconds after arrival. No database, access logging or third-party scripts. The reading screen can still display what it received.

## Reproduce the checks

```sh
python3 -B -m unittest -v
python3 proof/replay.py
python3 pack.py --check
docker compose config --quiet
```

The routing test covers 480 combinations of endpoints and other stations. The replay checks the two logs against the state machine with reconstructed heartbeats.

For a conventional Docker preview on a machine with Docker available, build and publish only to loopback.

```sh
docker build -t shortline:local .
docker run --rm -p 127.0.0.1:8462:8462 shortline:local
```

The equivalent non-container command is `python3 station.py`. Open `http://127.0.0.1:8462/?tour`. Regenerate the inline Compose document after editing sources with `python3 pack.py`.

The local build was tested with three isolated Chromium contexts. The original artwork is drawn with Canvas and system fonts. This project was made in collaboration with AI.
