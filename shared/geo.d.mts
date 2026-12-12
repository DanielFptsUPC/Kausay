// Tipos de geo.mjs para el frontend Angular.
export type Ring = [number, number][];
export type Polygon = Ring[];
export interface PreparedPart { polygon: Polygon; box: [number, number, number, number] }
export interface HasShape { shape: PreparedPart[] }

export function prepare(polygons: Polygon[]): PreparedPart[];
export function intersects(a: PreparedPart[], b: PreparedPart[]): boolean;
export function districtAt<T extends HasShape>(districts: T[], point: [number, number]): T | null;
export function regionBox(districts: HasShape[]): [number, number, number, number];
