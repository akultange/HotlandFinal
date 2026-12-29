# The wall

The broken wall of the signs (`src/components/Sign.astro`) is made here, in three steps, from `walls.json`: six walls, three for a wide
screen and three for an upright one (`-p`).

```sh
python3 tools/wall/crack.py  WORK   # what is broken, and how: heights (numpy, opencv)
python3 tools/wall/light.py  WORK   # lit, in Blender (pip install bpy); about an hour for all six
python3 tools/wall/pieces.py WORK   # the pictures in public/img/wall, and src/styles/walls.css
npx prettier --write src/styles/walls.css
```

`WORK` is a folder for what stands between the steps; nothing of it belongs in the repository. With names after it, only those walls
are made (the first two steps).

The words are not in the pictures. A piece is only light: the page multiplies it over dark stone and white paint, so a sign can say
anything, in any language. Where the light falls (`beam`) is decided in the last step, so it can be moved without the hour in
Blender.
