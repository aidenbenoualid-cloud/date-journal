import type { StyleSpecification } from 'maplibre-gl';

const STYLE_URL = 'https://tiles.openfreemap.org/styles/positron';

// First match wins. Recolors the plain gray base map to the journal's palette.
const LINES: [RegExp, string][] = [
  [/^waterway/, '#BFD6DB'],
  [/casing$/, '#E9D5C8'],
  [/motorway.*inner$/, '#FBDCC6'],
  [/major_inner$/, '#FFFFFF'],
  [/subtle$/, '#F0DDD1'],
  [/minor|path/, '#FFFFFF'],
  [/dashline$/, '#FBF5EF'],
  [/railway/, '#E3D3C8'],
  [/pier/, '#FAF3EC'],
  [/boundary/, '#D9BFB0'],
];
const FILLS: [RegExp, string][] = [
  [/^water$/, '#CBDFE3'],
  [/^park$/, '#DDE8CF'],
  [/wood/, '#D5E3C6'],
  [/residential/, '#F8EFE7'],
  [/^building$/, '#F2E5DA'],
  [/pier/, '#FAF3EC'],
];

export async function loadMapStyle(): Promise<StyleSpecification | string> {
  try {
    const res = await fetch(STYLE_URL);
    if (!res.ok) return STYLE_URL;
    const style = await res.json();
    for (const layer of style.layers) {
      const match = (rules: [RegExp, string][]) => rules.find(([id]) => id.test(layer.id))?.[1];
      layer.paint ??= {};
      if (layer.type === 'background') layer.paint['background-color'] = '#FAF3EC';
      if (layer.type === 'line') layer.paint['line-color'] = match(LINES) ?? layer.paint['line-color'];
      if (layer.type === 'fill') {
        const color = match(FILLS);
        if (color) layer.paint['fill-color'] = color;
        if (layer.id === 'building') layer.paint['fill-outline-color'] = '#E8D6C9';
      }
      if (layer.type === 'symbol' && !/shield/.test(layer.id)) {
        layer.paint['text-color'] = /water/.test(layer.id) ? '#6C929B' : /highway/.test(layer.id) ? '#9C7566' : '#5A3A2E';
        layer.paint['text-halo-color'] = '#FFFAF5';
      }
    }
    return style;
  } catch {
    return STYLE_URL;
  }
}
