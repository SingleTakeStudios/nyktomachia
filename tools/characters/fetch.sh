#!/bin/sh
# Downloads the inputs for build.py (about 1.1 GB) and rebuilds assets-src/people. Usage: tools/characters/fetch.sh <empty work folder>
set -e
W=${1:?give an empty work folder}; HERE=$(cd "$(dirname "$0")/../.." && pwd); RB=https://raw.githubusercontent.com/microsoft/Microsoft-Rocketbox/master; UAL=https://raw.githubusercontent.com/J-Ponzo/gltf-universal-animation-library/main/glTF
mkdir -p "$W/av" "$W/anim" "$W/ual" "$HERE/assets-src/people"
curl -fsS "https://api.github.com/repos/microsoft/Microsoft-Rocketbox/git/trees/master?recursive=1" -o "$W/tree.json"
get() { # <avatar>: its FBX and colour, normal and opacity textures
  grep -oE "\"Assets/Avatars/[^\"]+/$1/(Export|Textures)/[^\"]+\.(fbx|tga)\"" "$W/tree.json" | tr -d '"' | grep -vE 'specular|_facial' | while read -r p; do mkdir -p "$W/av/$1"; curl -fsS "$RB/$p" -o "$W/av/$1/$(basename "$p")"; done; }
for s in m f; do for c in idle_breathe_01 idle_look_around_01 idle_neutral_01 walk_neutral run_neutral run_fast_01 sit_chair_idle_neutral_01; do
  p=$(grep -oE "\"Assets/Animations/[^\"]+/${s}_$c\.max\.fbx\"" "$W/tree.json" | head -1 | tr -d '"'); curl -fsS "$RB/$p" -o "$W/anim/${s}_$c.max.fbx"; done; done
curl -fsS "$UAL/AnimationLibrary_Godot_Standard.gltf" -o "$W/ual/lib.gltf"; curl -fsS "$UAL/AnimationLibrary_Godot_Standard.bin" -o "$W/ual/AnimationLibrary_Godot_Standard.bin"
build() { blender -b --factory-startup -P "$HERE/tools/characters/build.py" -- "$@"; }
while read -r avatar name size who; do get "$avatar"; build avatar "$W/av/$avatar" "$HERE/assets-src/people/$name.glb" "$size" $who </dev/null; done <<LIST
Male_Adult_08 hero_m 1024 nikos
Female_Adult_01 hero_f 1024 danae
Business_Male_02 ped_suit_m 512
Business_Female_04 ped_suit_f 512
Female_Adult_12 ped_hoodie_f 512
Female_Adult_17 ped_green_f 512
Female_Adult_08 ped_tee_f 512
Male_Adult_04 ped_jacket_m 512
Male_Adult_12 ped_denim_m 512
Male_Adult_03 ped_tweed_m 512
Construction_Male_08 ped_worker_m 512
Male_Adult_16 ped_tee_m 512
LIST
# uniforms; the couple's uniforms get their own heads
while read -r avatar name size head; do get "$avatar"; build soldier "$W/av/$avatar" "$HERE/assets-src/people/$name.glb" "$size" ${head:+"$W/av/$head"} </dev/null; done <<LIST
Military_Male_04 hero_army_m 1024 Male_Adult_08
Military_Female_01 hero_army_f 1024 Female_Adult_01
Military_Male_02 sergeant_m 1024
Military_Male_03 soldier_a_m 512
Military_Male_01 soldier_b_m 512
Military_Female_01 soldier_c_f 512
LIST
build clips "$W/av/Male_Adult_08" "$W/anim" m "$W/ual/lib.gltf" "$HERE/assets-src/people/anim_m.glb"
build clips "$W/av/Female_Adult_01" "$W/anim" f "$W/ual/lib.gltf" "$HERE/assets-src/people/anim_f.glb"
cd "$HERE" && node tools/assets/optimize.mjs people
