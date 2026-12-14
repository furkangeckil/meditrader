import { useMemo } from "react";
import { geoMercator, geoPath, type GeoProjection } from "d3-geo";
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import type { FeatureCollection } from "geojson";
import land50 from "world-atlas/land-50m.json";
import type { PortId, RunView } from "./view";

export const W = 1000;
export const H = 560;

const landTopo = land50 as unknown as Topology<{ land: GeometryCollection }>;
const LAND = feature(landTopo, landTopo.objects.land) as unknown as FeatureCollection;

export interface MapGeometry {
  proj: GeoProjection;
  landPath: string;
  /** port id → screen position */
  xy: Map<PortId, [number, number]>;
}

/** Mercator fitted to the ports (1.5° margin), Natural Earth 1:50m land clipped to the frame. */
export function useMapGeometry(map: RunView["map"]): MapGeometry {
  return useMemo(() => {
    const lons = map.ports.map((p) => p.lon);
    const lats = map.ports.map((p) => p.lat);
    const pad = 1.5;
    const bbox: FeatureCollection = {
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          properties: {},
          geometry: {
            type: "MultiPoint",
            coordinates: [
              [Math.min(...lons) - pad, Math.min(...lats) - pad],
              [Math.max(...lons) + pad, Math.max(...lats) + pad],
            ],
          },
        },
      ],
    };
    const proj = geoMercator().fitExtent(
      [
        [10, 10],
        [W - 10, H - 10],
      ],
      bbox,
    );
    proj.clipExtent([
      [0, 0],
      [W, H],
    ]);
    const xy = new Map<PortId, [number, number]>();
    for (const p of map.ports) xy.set(p.id, proj([p.lon, p.lat]) as [number, number]);
    return { proj, landPath: geoPath(proj)(LAND) ?? "", xy };
  }, [map]);
}

/** Point at fraction `t` (0..1) along a polyline of port positions, weighting each leg by its sailing days. */
export function alongRoute(pts: [number, number][], days: number[], t: number): [number, number] {
  if (pts.length < 2) return pts[0] ?? [0, 0];
  const total = days.reduce((a, b) => a + b, 0) || 1;
  let left = Math.min(Math.max(t, 0), 1) * total;
  for (let i = 0; i < days.length; i++) {
    if (left <= days[i] || i === days.length - 1) {
      const k = days[i] > 0 ? Math.min(left / days[i], 1) : 1;
      const [a, b] = [pts[i], pts[i + 1]];
      return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    }
    left -= days[i];
  }
  return pts[pts.length - 1];
}
