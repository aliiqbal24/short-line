# Short Line on Admiral OS

![The offline Admiral console running the shortline configuration](admiral.png)

I tested the real Admiral x86 operating system in a disposable QEMU/KVM guest on an x86_64 PC. The console shows **Running** with configuration **shortline**. **Offline** refers to the cloud connection. The application inside the VM was reachable through one loopback forward. No device registration, managed rollout, physical Pi, multi-device Admiral fleet or physical display wall is represented here.

[Continuous recording](https://aliiqbal24.github.io/short-line/boot.mp4) · [Narrated film](https://aliiqbal24.github.io/short-line/demo.mp4) · [English subtitles](Short-Line.srt)

## Check the logs in seconds

From the project root, run `python3 proof/replay.py`. It compares six file hashes and replays both trips from each recording against the actual service logic. It supplies a compatible heartbeat schedule since individual polls were not recorded. It tests consistency only. To observe an independent boot follow the VM steps below.

The narrated film uses a separate browser take on the same Admiral image. Its [dispatch and opening events](tour.json) use the recording clock before editing. The console insert comes from the continuous test. The film’s removal countdown illustrates the lease duration.

## Evidence

- The [input hashes](INPUTS.sha256) identify the standard Compose and board files before building. [Build excerpts](build.txt) show one service, one image, and the actual system and agent versions.
- During the [continuous run](pass.json), the first successful HTTP health check arrived 13.02 seconds after the launch script started. The three isolated Chromium contexts joined the same line. Juniper sent a note over two hops. After Snowcap read it, I closed Copper Hill’s browser context. The remaining clients saw its lease expire. The reply traveled directly back over one hop. Server-assigned transit time fell from 7.8 seconds to 3.9 seconds. Those times exclude the pre-departure delay, polling and opening the note.
- The [guest HTTP check](http-proof.txt) verified all four served assets against the source bytes and received HTTP 200 at `/health`. A separate [narrow-screen pass](narrow-screens.json) tested the same deployment in three differently sized Chromium contexts. The screenshot and narrow-screen check came from the preceding cold boot of the same image.
- The operating system was Admiral x86 `1.2.50132504245001` with agent `v00053.4`. QEMU 11.1.2 used KVM, two virtual CPUs, 3 GiB RAM, UEFI, an e1000e network card and a disposable 20 GiB virtual NVMe drive. No host storage device was attached.

## Repeat in a disposable VM

Use an x86_64 Linux development machine with KVM, Python 3.11+, QEMU x86, qemu-img and matching non-Secure-Boot OVMF firmware files. The [Admiral local build guide](https://docs.admrl.co/getting-started/build-from-compose/) explains the tool requirements. I built the [official CLI](https://github.com/AdmrlOS/admrl-cli/tree/feee2a81efb7754978a60acc7e1388b3b616d3ae) directly from its unmodified tree with Go 1.27.5, GNU Make and its vendored dependencies. In the extracted CLI source directory I ran `GOFLAGS="-mod=vendor -buildvcs=false" GOPROXY=off make build` and used `bin/admrl`. The tool must include its embedded assembler.

From the project root, prepare a private build directory. The image build uses the network to fetch public media and the container. It can generate private provisioning material and change its copy of admiral.yaml. Keep the whole build directory outside the repository.

```sh
umask 077
work=$(mktemp -d)
cp admiral.yaml docker-compose.yml "$work/"
(cd "$work" && admrl build --check && admrl build -o shortline.img)
python3 proof/offline.py "$work/shortline.img" \
  --code /usr/share/edk2/x64/OVMF_CODE.4m.fd \
  --vars /usr/share/edk2/x64/OVMF_VARS.4m.fd
```

Adjust the firmware paths for your distribution. Run from a normal user account. The launcher requires a regular image file. Its temporary overlay absorbs disk changes, and it uses a private copy of blank firmware variables. Allow the initial setup reboot to complete. The [isolated QEMU network](https://www.qemu.org/docs/master/system/invocation.html) uses `restrict=on`, IPv6 off and only the explicit 127.0.0.1:18462 to guest port 8462 forward. Leave isolation enabled throughout. A device with internet access may automatically register with Admiral even with telemetry off.

In a second terminal, from the repository root, run `python3 proof/check.py`. Then open [the forwarded application](http://127.0.0.1:18462/) and follow the three-tab instructions in the main README. Ctrl+C stops the guest and removes its disposable overlay. The untouched private image remains in the build directory. Never publish a device image or copy a post-build board profile back into the repository.

The recorded counts and timings describe this run. Public media and container tags may change. The local build and boot do not require a cloud login. The [Holiday Pi Bake Off rules](https://admrl.co/holiday-pi-bake-off#rules) separately require a free account to enter.
