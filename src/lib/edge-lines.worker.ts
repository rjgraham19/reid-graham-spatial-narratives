import { edgeLines, type EdgeJob } from "./edge-lines";

self.onmessage = (event: MessageEvent<EdgeJob[]>) => {
  const lines = event.data.map(edgeLines);
  (self as unknown as Worker).postMessage(lines, lines.map((l) => l.buffer as ArrayBuffer));
};
