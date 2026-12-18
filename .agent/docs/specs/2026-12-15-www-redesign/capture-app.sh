#!/bin/bash
# usage: capture-app.sh <page: home|features|roadmap|founding|services> <width: 1280|390> <theme: dark|light> [motion|reduced]
set -e
page=$1; w=$2; theme=$3; motion=${4:-reduced}
D=$(cd "$(dirname "$0")" && pwd); out="$D/screenshots/app/$page-$w-$theme-$motion.png"; mkdir -p "$D/screenshots/app"
path=/$page; [ "$page" = home ] && path=/
ardia browse set viewport "$w" 900 1 >/dev/null
if [ "$motion" = reduced ]; then ardia browse set media "$theme" reduced-motion >/dev/null; else ardia browse set media "$theme" >/dev/null; fi
ardia browse batch >/dev/null 2>&1 <<B
open http://localhost:3030$path
eval localStorage.setItem("vex-theme", "$theme")
reload
wait 3500
B
ardia browse screenshot --full "$out" >/dev/null
echo "$out"
