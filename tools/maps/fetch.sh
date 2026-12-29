#!/bin/sh
# Downloads the raw data for a city map into <dir>: streets, buildings, parks and coast from OpenStreetMap (ODbL), heights from the Terrain Tiles on AWS.
# Where OpenStreetMap has few buildings (Xanthi), also the outlines Microsoft traced from satellite images (Global ML Building Footprints, ODbL).
# Usage: tools/maps/fetch.sh athens|thessaloniki|serres|xanthi|istanbul|moscow|tbilisi|dubai|mumbai|shanghai|tokyo|sydney|antarctica|rio|sanfrancisco|newyork|london|paris|capetown|nairobi|cairo <dir>
set -e
D=$2; T=https://s3.amazonaws.com/elevation-tiles-prod/terrarium
case $1 in
  athens) B="37.9525,23.7032,37.9995,23.7628"; DEM="9270 9274 6315 6323"; FAR="578 580 394 396"; RIM="";;
  thessaloniki) B="40.6099,22.9170,40.6571,22.9790"; DEM="9233 9238 6162 6167"; FAR="576 578 384 386"; RIM="143 145 95 97";;
  serres) B="41.0640,23.5078,41.1120,23.5712"; DEM="9261 9264 6136 6138"; FAR="577 579 382 384"; RIM="143 145 94 96";;
  xanthi) B="41.1130,24.8552,41.1610,24.9188"; DEM="9322 9326 6132 6136"; FAR="581 583 382 384"; RIM="144 146 94 96"; PRINTS="Greece,120322233";;
  istanbul) B="40.9950,28.9457,41.0430,29.0093"; DEM="9508 9513 6139 6143"; FAR="593 595 382 384"; RIM="147 149 94 96";;
  moscow) B="55.7260,37.5774,55.7740,37.6626"; DEM="9902 9906 5120 5124"; FAR="618 620 319 321"; RIM="153 155 79 81" WATER=1;;
  tbilisi) B="41.6710,44.7679,41.7190,44.8321"; DEM="10229 10232 6099 6102"; FAR="638 640 380 382"; RIM="158 160 94 96" WATER=1;;
  dubai) B="25.1910,55.2535,25.2390,55.3065"; DEM="10706 10709 7004 7006"; FAR="668 670 436 438"; RIM="166 168 108 110" WATER=1;;
  mumbai) B="18.9160,72.8038,18.9640,72.8542"; DEM="11505 11507 7312 7315"; FAR="718 720 456 458"; RIM="178 180 113 115" WATER=1;;
  shanghai) B="31.2140,121.4672,31.2620,121.5228"; DEM="13720 13722 6692 6695"; FAR="856 858 417 419"; RIM="213 215 103 105" WATER=1;;
  tokyo) B="35.6400,139.6941,35.6880,139.7529"; DEM="14549 14552 6451 6453"; FAR="908 910 402 404"; RIM="226 228 99 101" WATER=1;;
  sydney) B="-33.8860,151.1833,-33.8380,151.2407"; DEM="15072 15075 9830 9832"; FAR="941 943 613 615"; RIM="234 236 152 154" WATER=1;;
  antarctica) B="-77.8699,166.5564,-77.8221,166.7836"; DEM="15772 15782 14027 14038"; FAR="982 989 873 880"; RIM="241 251 214 224" WATER=1;;
  rio) B="-22.9800,-43.2059,-22.9320,-43.1541"; DEM="6225 6228 9264 9267"; FAR="388 390 578 580"; RIM="96 98 143 145" WATER=1;;
  sanfrancisco) B="37.7800,-122.4822,37.8280,-122.4218"; DEM="2617 2620 6329 6332"; FAR="162 164 394 396"; RIM="39 41 97 99" WATER=1;;
  newyork) B="40.7260,-74.0165,40.7740,-73.9535"; DEM="4823 4826 6156 6159"; FAR="300 302 383 385"; RIM="74 76 95 97" WATER=1;;
  london) B="51.4816,-0.1478,51.5294,-0.0712"; DEM="8185 8188 5446 5449"; FAR="510 512 339 341"; RIM="126 128 84 86" WATER=1;;
  paris) B="48.8361,2.2837,48.8839,2.3563"; DEM="8295 8299 5634 5637"; FAR="517 519 351 353"; RIM="128 130 87 89" WATER=1;;
  capetown) B="-33.9520,18.3892,-33.9040,18.4468"; DEM="9028 9031 9833 9836"; FAR="563 565 613 615"; RIM="140 142 152 154" WATER=1;;
  nairobi) B="-1.3141,36.7961,-1.2659,36.8439"; DEM="9866 9868 8249 8251"; FAR="615 617 514 516"; RIM="153 155 127 129" WATER=1;;
  cairo) B="29.9590,31.1204,30.0070,31.1756"; DEM="9608 9610 6759 6761"; FAR="599 601 421 423"; RIM="149 151 104 106" WATER=1;;
  *) echo "Unknown city: $1" >&2; exit 1;;
esac
PRINTS=${PRINTS:-}; WATER=${WATER:-}; mkdir -p "$D/osm" "$D/dem" "$D/far" "$D/rim"
q() { [ -s "$D/osm/$1.json" ] || { curl -sf -m 280 -A "game-map-tool/1.0" --data-urlencode "data=$2" https://overpass-api.de/api/interpreter -o "$D/osm/$1.part" && mv "$D/osm/$1.part" "$D/osm/$1.json"; }; }
tiles() { [ -n "$6" ] || return 0; for x in $(seq "$3" "$4"); do for y in $(seq "$5" "$6"); do echo "$2/$x/$y $D/$1/${x}_$y.png"; done; done | xargs -P 6 -L 1 sh -c 'curl -sf --retry 3 -o "$2" "$0/$1.png"' "$T"; }
tiles dem 14 $DEM; tiles far 10 $FAR; tiles rim 8 $RIM
q roads "[out:json][timeout:200];way[highway]($B);out body geom;"
q areas "[out:json][timeout:200];(way[leisure~\"park|garden|pitch|stadium|playground\"]($B);relation[leisure~\"park|garden|stadium\"]($B);way[landuse~\"grass|forest|cemetery|recreation_ground|meadow\"]($B);way[natural~\"wood|scrub|tree_row|bare_rock|cliff|coastline\"]($B);relation[natural~\"wood|scrub\"]($B);way[historic]($B);relation[historic]($B);way[barrier=city_wall]($B);way[place=square]($B);way[highway=pedestrian][area=yes]($B);node[place~\"suburb|neighbourhood|quarter|square\"]($B);node[historic]($B);node[tourism~\"attraction|museum|artwork\"]($B);node[natural=tree]($B););out body geom;"
[ -z "$WATER" ] || q water "[out:json][timeout:200];(way[natural=water]($B);relation[natural=water]($B););out body geom;"
q buildings "[out:json][timeout:250];(way[building]($B);relation[building][type=multipolygon]($B););out body geom;"
[ -z "$PRINTS" ] || [ -s "$D/osm/footprints.csv.gz" ] || { U=$(curl -sf --retry 3 https://minedbuildings.z5.web.core.windows.net/global-buildings/dataset-links.csv | grep "^$PRINTS," | cut -d, -f3); curl -sf --retry 3 "$U" -o "$D/osm/footprints.csv.gz"; }
