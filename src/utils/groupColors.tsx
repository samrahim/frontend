export const DEFAULT_GROUP_COLOR = "#4CAF50";

export const hexToInt = (hex: string): number => {
  const cleanHex = hex.replace("#", "");
  return Number.parseInt(cleanHex, 16) || 0;
};

export const intToHex = (colorInt: number | null | undefined): string => {
  if (colorInt === null || colorInt === undefined) return DEFAULT_GROUP_COLOR;
  return `#${colorInt.toString(16).padStart(6, "0")}`;
};
