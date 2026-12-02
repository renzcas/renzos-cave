# Recovered Assets

This is a short, manually checked shortlist from the local inventory, not a
claim that every scanned file is ready to ship. The full inventory is saved
outside OneDrive at `C:\Users\rjcas\Renzoverse_AssetInventory.csv`.

## Scan summary

The scan recorded 5,041 file paths under `C:\Users\rjcas` and `D:\`:

| Category | Records |
| --- | ---: |
| Images and sprites | 4,935 |
| 3D models | 24 |
| Lore and design documents | 82 |
| Audio files | 0 |

The scanner recognizes WAV, MP3, OGG, FLAC, and M4A. No files with those
extensions were present in this inventory. Screenshot-like filenames were
also checked; the recent samples were desktop/browser captures, not Cave
gameplay, so none are promoted as a game screenshot.

## Best models

| Asset | Finding | Use |
| --- | --- | --- |
| [Axehorn Brute GLB](../../frontend/cave-ui/src/assets/Meshy_AI_Axehorn_Brute_1022154537_texture.glb) | 13.38 MB; the two copies in the active asset folder have identical SHA-256 hashes. Browser preview: 1 mesh, no skinned mesh, no animations. | Candidate in the in-app avatar comparison. |
| [Emberblade Warrior GLB](<../../frontend/cave-ui/src/assets/Meshy_AI_Emberblade_Warrior_St_1022153558_texture (2).glb>) | 10.95 MB. Browser preview: 1 mesh, no skinned mesh, no animations. | Temporary in-world avatar; primitive Trog is the load-failure fallback. |
| `Trog.blend` | `C:\Users\rjcas\OneDrive\Documents\Trog.blend`; Blender inspection found only the default 2×2×2 cube mesh (8 vertices, 6 faces), with no character materials. | Not a Trog avatar; do not export or use as the third candidate. |

The comparison uses the procedural Trog fallback alongside the two GLBs. It
reports mesh, rig, and animation counts when each model loads. Other
inventory models—including a Furyclaw Bear, a mythic warrior, Plato statues,
and a generic `MODEL.glb`—remain unreviewed.

## Best sprites and character art

The active Cave UI contains [Trog_png](../../frontend/cave-ui/src/assets/Trog_png.png),
[Trog walk art](../../frontend/cave-ui/src/assets/trog-walk.png), and
[Trog style variations](../../frontend/cave-ui/src/assets/trog-3-vers.png).
The inventory also found `C:\Users\rjcas\OneDrive\Pictures\Croman\Trog_fire_sprite.png`.
These are useful visual references, but the reviewed files are illustrations
or single poses—not a confirmed, animation-ready sprite sheet. The active UI's
configured `/assets/sprites/trog.png` URL does not exist under
`frontend/cave-ui/public`, so no Trog sprite currently loads from that path.

## Best lore

- `C:\Users\rjcas\OneDrive\Documents\lore.txt` — clearest recovered statement
  of the cyclical Hyperborean, Lemurian, and Atlantean civilizations and their
  repeated cataclysms.
- [Renzoverse_Map.md](../../../../Renzoverse_Map.md) — current journey and
  pillar map; use this as the project reference rather than treating an old
  image as the canonical route.
- `C:\Users\rjcas\OneDrive\Documents\TROG THE CAVE‑GLYPH BARBARIAN.txt` —
  contains Trog character and sprite-production notes; review before merging
  its generated instructions into current gameplay.

## Best maps and screenshots

- `C:\Users\rjcas\OneDrive\Pictures\map showing the jour.png` — illustrated
  Odysseus/Aeneas route map; useful mythic travel inspiration, not the current
  Cave level map.
- `C:\Users\rjcas\OneDrive\Pictures\Croman\TheCAve.png` — Cave concept art
  depicting the Golden Bough, entrance, and TELE-TREE; use as a moodboard, not
  as a playable level layout.
- **Gameplay screenshots:** none verified in the reviewed sample. Capture a
  fresh Cave screenshot after the vertical slice is traversable.

## Follow-up

1. Review the avatar comparison in the Cave UI before choosing a replacement.
2. Keep the two matching Axehorn copies deduplicated.
3. Inventory or create animation-ready Trog sprite frames and Cave ambience
   separately; neither was confirmed in this scan.
