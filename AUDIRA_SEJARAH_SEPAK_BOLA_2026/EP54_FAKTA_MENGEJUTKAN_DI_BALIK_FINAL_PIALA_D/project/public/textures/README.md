# Photo PBR surfaces (CC0)

Source: ambientCG (https://ambientcg.com), licence CC0 1.0: free for commercial use, no attribution required.
Downloaded 2026-11-27 as 1K-JPG, re-encoded (ffmpeg -q:v 5, normal -q:v 3). Master copy with the
original files: `E:/ASET/ASSET-AUDIRA/textures/` (`_ids.txt`, `_zips/`, `_raw/`).

| kind | ambientCG id |
|---|---|
| asphalt | Asphalt031 |
| bark | Bark014 |
| concrete | Concrete034 |
| dirt | Ground049B |
| fabric | Fabric087 (check print; normal/roughness plain) |
| cloth | Fabric036 (plain linen, character clothes) |
| denim | Fabric069 (blue denim twill, trousers) |
| grass | Grass004 |
| metal | Metal049A |
| planks | Planks021 |
| plaster | Plaster001 |
| rock | Rock030 |
| sand | Ground054 |
| snow | Snow010A |
| wood | Wood049 |

Files per kind: `color.jpg` (sRGB), `normal.jpg` (OpenGL), `roughness.jpg`, `metalness.jpg` (metal only).
Code: `src/core/materials/surfaces.ts` + `Surface.tsx`. Check: `npx remotion still src/index.ts SurfaceDemoPreview out/surfaces.png --frame=60`.
