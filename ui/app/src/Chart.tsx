import { useEffect, useRef } from "react";
import * as echarts from "echarts";

/** Thin ECharts wrapper: one instance per element, option replaced on change, resized with the element. */
export function Chart({
  option,
  height = 260,
  onClick,
}: {
  option: echarts.EChartsOption;
  height?: number;
  onClick?: (p: echarts.ECElementEvent) => void;
}) {
  const el = useRef<HTMLDivElement>(null);
  const chart = useRef<echarts.ECharts | null>(null);
  const click = useRef(onClick);
  click.current = onClick;

  useEffect(() => {
    if (!el.current) return;
    const c = echarts.init(el.current);
    chart.current = c;
    c.on("click", (p) => click.current?.(p as echarts.ECElementEvent));
    const ro = new ResizeObserver(() => c.resize());
    ro.observe(el.current);
    return () => {
      ro.disconnect();
      c.dispose();
      chart.current = null;
    };
  }, []);

  useEffect(() => {
    chart.current?.setOption(option, { notMerge: true });
  }, [option]);

  return <div ref={el} style={{ width: "100%", height }} />;
}
