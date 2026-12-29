#!/bin/sh
# Downloads the raw data for a city map into <dir>: streets, buildings, parks and coast from OpenStreetMap (ODbL), heights from the Terrain Tiles on AWS.
# Usage: tools/maps/fetch.sh athens|thessaloniki <dir>
set -e
D=$2; T=https://s3.amazonaws.com/elevation-tiles-prod/terrarium
case $1 in
  athens) B="37.9525,23.7032,37.9995,23.7628"; DEM="9270 9274 6315 6323"; FAR="578 580 394 396"; RIM="";;
  thessaloniki) B="40.6099,22.9170,40.6571,22.9790"; DEM="9233 9238 6162 6167"; FAR="576 578 384 386"; RIM="143 145 95 97";;
  *) echo "Unknown city: $1" >&2; exit 1;;
esac
mkdir -p "$D/osm" "$D/dem" "$D/far" "$D/rim"
q() { [ -s "$D/osm/$1.json" ] || { curl -sf -m 280 -A "game-map-tool/1.0" --data-urlencode "data=$2" https://overpass-api.de/api/interpreter -o "$D/osm/$1.part" && mv "$D/osm/$1.part" "$D/osm/$1.json"; }; }
tiles() { [ -n "$6" ] || return 0; for x in $(seq "$3" "$4"); do for y in $(seq "$5" "$6"); do echo "$2/$x/$y $D/$1/${x}_$y.png"; done; done | xargs -P 6 -L 1 sh -c 'curl -sf --retry 3 -o "$2" "$0/$1.png"' "$T"; }
tiles dem 14 $DEM; tiles far 10 $FAR; tiles rim 8 $RIM
q roads "[out:json][timeout:200];way[highway]($B);out body geom;"
q areas "[out:json][timeout:200];(way[leisure~\"park|garden|pitch|stadium|playground\"]($B);relation[leisure~\"park|garden|stadium\"]($B);way[landuse~\"grass|forest|cemetery|recreation_ground|meadow\"]($B);way[natural~\"wood|scrub|tree_row|bare_rock|cliff|coastline\"]($B);relation[natural~\"wood|scrub\"]($B);way[historic]($B);relation[historic]($B);way[barrier=city_wall]($B);way[place=square]($B);way[highway=pedestrian][area=yes]($B);node[place~\"suburb|neighbourhood|quarter|square\"]($B);node[historic]($B);node[tourism~\"attraction|museum|artwork\"]($B);node[natural=tree]($B););out body geom;"
q buildings "[out:json][timeout:250];(way[building]($B);relation[building][type=multipolygon]($B););out body geom;"
