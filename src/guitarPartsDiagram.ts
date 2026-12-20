export const guitarDiagramHeight = 138;

export function guitarPartsDiagram(width: number) {
  const bridgeWidth = Math.max(10, width * 0.06);
  const bridge = { left: width * 0.18 - bridgeWidth / 2, top: 57, width: bridgeWidth, height: 24 };
  const rosetteRadius = Math.min(19, width * 0.064);
  const rosette = { left: width * 0.34 - rosetteRadius, top: 67 - rosetteRadius,
    width: 2 * rosetteRadius, height: 2 * rosetteRadius, borderRadius: rosetteRadius };

  // Labels 1, 2 and 5 sit above the instrument. Labels 3, 4 and 6 sit below.
  const callouts = [
    { x: width * 0.09, labelY: 13, pointY: 50 },
    { x: rosette.left + rosetteRadius, labelY: 13, pointY: rosette.top + 2 },
    { x: bridge.left + bridge.width / 2, labelY: 125, pointY: bridge.top + bridge.height - 4 },
    { x: width * 0.59, labelY: 125, pointY: 75 },
    { x: width * 0.8 - 1.5, labelY: 13, pointY: 59 },
    { x: width * 0.89, labelY: 125, pointY: 82 },
  ];
  return { bridge, rosette, callouts };
}
