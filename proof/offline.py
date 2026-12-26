#!/usr/bin/env python3
"""Run one local Admiral x86 raw disk under KVM. Never pass a physical drive.
Only loopback port 18462 is forwarded to Short Line. Ctrl+C closes the isolated VM.
"""
from pathlib import Path
import argparse, json, os, shutil, socket, subprocess, tempfile, time
import urllib.request as http
from http.client import HTTPException

def command(tool):
    path=shutil.which(tool)
    if not path: raise SystemExit("Missing " + tool)
    return path

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("image",type=Path, help="Finished, uncompressed Admiral disk image (.img)")
    parser.add_argument("--code",required=True,type=Path,help="UEFI OVMF_CODE firmware")
    parser.add_argument("--vars",required=True,type=Path,help="Blank OVMF_VARS template")
    parser.add_argument("--seconds",type=int,default=900)
    parser.add_argument("--nic",choices=["e1000e","virtio-net-pci","e1000"],default="e1000e")
    parser.add_argument("--disk",choices=["nvme","virtio","sata"],default="nvme")
    opt=parser.parse_args()
    os.umask(0o077)
    base=opt.image.resolve()
    if base.suffix!=".img" or not base.is_file() or not opt.code.is_file() or not opt.vars.is_file():
        raise SystemExit("Use regular firmware files and an Admiral .img file only.")
    if os.geteuid()==0: raise SystemExit("Run as a normal user.")
    qemu=command("qemu-system-x86_64")
    with socket.socket() as s:
        s.setsockopt(socket.SOL_SOCKET,socket.SO_REUSEADDR,1)
        s.bind(("127.0.0.1",18462))
    with tempfile.TemporaryDirectory(prefix="rail-",dir=".") as tmp:
        work=Path(tmp).resolve()
        print("Private temporary files",work.name,flush=True)
        shutil.copyfile(opt.vars,work/"vars.fd")
        shutil.copyfile(opt.code,work/"code.fd")
        subprocess.run([command("qemu-img"),"create","-q","-f","qcow2","-F","raw","-b",str(base),"disk.qcow2","20G"],cwd=work,check=True)
        devices={"nvme":"nvme,serial=railway-demo,drive=rail","virtio":"virtio-blk-pci,drive=rail","sata":"ide-hd,bus=ide.0,drive=rail"}
        args=[qemu,"-machine","q35,accel=kvm","-cpu","host","-smp","2","-m","3072",
              "-nodefaults","-display","none","-device","VGA",
              "-serial","file:serial.private","-qmp","unix:local.qmp,server=on,wait=off",
              "-drive","if=pflash,unit=0,format=raw,readonly=on,file=code.fd",
              "-drive","if=pflash,unit=1,format=raw,file=vars.fd",
              "-drive","file=disk.qcow2,format=qcow2,if=none,id=rail",
              "-device",devices[opt.disk]+",bootindex=1",
              "-netdev","user,id=lan,restrict=on,ipv6=off,hostfwd=tcp:127.0.0.1:18462-10.0.2.15:8462",
              "-device",opt.nic+",netdev=lan"]
        if os.getenv("QEMU_FIRMWARE"): args.extend(["-L",os.environ["QEMU_FIRMWARE"]])
        with subprocess.Popen(args,cwd=work) as guest:
            print("UEFI guest started. Outbound routes blocked. Only http://127.0.0.1:18462/ is forwarded.",flush=True)
            then=time.monotonic(); reported=False
            client=http.build_opener(http.ProxyHandler({}))
            try:
                while guest.poll() is None:
                    if time.monotonic()-then>=opt.seconds or (work/"stop").is_file(): break
                    if not reported:
                        try:
                            with client.open("http://127.0.0.1:18462/health",timeout=1) as response:
                                data=json.load(response)
                            if data.get("ready") is True:
                                print("Ready after %.1f s. Short Line health reports ready=true."%(time.monotonic()-then),flush=True)
                                reported=True
                        except (OSError,ValueError,HTTPException): pass
                    time.sleep(1)
                if not reported: raise SystemExit("No successful health response from the guest.")
            except KeyboardInterrupt:
                pass
            finally:
                if guest.poll() is None:
                    guest.terminate()
                    try:guest.wait(timeout=8)
                    except subprocess.TimeoutExpired:guest.kill()
                print("Ending guest and discarding its overlay and private UEFI variables.",flush=True)
if __name__=="__main__":main()
