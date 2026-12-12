export const FLAVORS = [
  { id: 'none', label: 'Vanilla', hex: '#E5D9D0', textDark: true },
  { id: 'strawberry', label: 'Strawberry', hex: '#FF5FA2', textDark: false },
  { id: 'mint', label: 'Mint', hex: '#3DDBA9', textDark: true },
  { id: 'lemon', label: 'Lemon', hex: '#FFD84D', textDark: true },
  { id: 'grape', label: 'Grape', hex: '#8B5CF6', textDark: false },
  { id: 'orange', label: 'Orange', hex: '#FF9F45', textDark: true },
  { id: 'blueberry', label: 'Blueberry', hex: '#4DA3FF', textDark: false },
];

export function getFlavor(id) {
  return FLAVORS.find((f) => f.id === id) || FLAVORS[0];
}
