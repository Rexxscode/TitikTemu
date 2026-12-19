export const CLUSTER_LETTERS = ['A', 'B', 'C', 'D'] as const

/** Okabe-Ito colour-blind safe palette: blue, vermillion, bluish green. */
export const CLUSTER_COLORS_LIGHT = ['#0072b2', '#d55e00', '#009e73', '#cc79a7'] as const
export const CLUSTER_COLORS_DARK = ['#5ab7f5', '#ff8a4c', '#2fd3a5', '#f09ad0'] as const

export type ClusterShape = 'circle' | 'square' | 'triangle'

const SHAPES: ClusterShape[] = ['circle', 'square', 'triangle']

export function clusterLetter(index: number): string {
  return CLUSTER_LETTERS[index] ?? String.fromCharCode(65 + index)
}

export function clusterColor(index: number, dark = false): string {
  const palette = dark ? CLUSTER_COLORS_DARK : CLUSTER_COLORS_LIGHT
  return palette[index % palette.length]
}

export function clusterShape(index: number): ClusterShape {
  return SHAPES[index % SHAPES.length]
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}
