#!/bin/sh
# Compress every GLB from art/export3d.py with meshopt (keeps node names and materials) and pack it as {"glb": base64}.
# Needs @gltf-transform/cli (npm i @gltf-transform/cli in a scratch dir; set GT to its npx path if not on PATH).
set -e
IN=$1; OUT=$2; mkdir -p "$OUT"
for f in "$IN"/*.glb; do
  n=$(basename "$f" .glb)
  ${GT:-npx gltf-transform} optimize "$f" "$IN/$n.opt.glb" --compress meshopt --texture-compress false --simplify-error 0.002 --flatten false --palette false --instance false >/dev/null
  python3 -I -c "import base64,json,sys; json.dump({'glb': base64.b64encode(open(sys.argv[1],'rb').read()).decode()}, open(sys.argv[2],'w'))" "$IN/$n.opt.glb" "$OUT/$n.json"
  rm "$IN/$n.opt.glb"; echo "$n $(wc -c < "$OUT/$n.json")"
done
