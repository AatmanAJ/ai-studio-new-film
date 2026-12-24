/** Small wrappers around the ffmpeg binaries. Every failure throws: a bad encode never passes for a finished one. */
import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import type { Writable } from "node:stream";
import { FRAME_RATE } from "../film.ts";

/**
 * The palette was measured on decoded frames that read almost two levels (of 255) darker than the film itself, white
 * included; only black was black. The encoder puts those two levels back, easing in above black, and works in 12 bits
 * so that no gradient gains a step.
 */
const LIFT = lift(1.8, 1.2);

function lift(levels: number, knee: number): string {
  const unit = 4095 / 255;
  const curve = `'min(maxval,val+${levels * unit}*(1-exp(-val/${knee * unit})))'`;
  return `format=gbrp12,lutrgb=r=${curve}:g=${curve}:b=${curve}`;
}

/** Converts full-range RGB to tagged, limited-range BT.709, the way players expect it. */
const BT709 = [
  "-vf",
  `${LIFT},scale=out_color_matrix=bt709:out_range=tv:flags=lanczos+accurate_rnd+full_chroma_int,format=yuv420p,` +
    "setparams=colorspace=bt709:color_primaries=bt709:color_trc=bt709:range=tv",
  "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv",
];

export interface Encoder {
  readonly stdin: Writable;
  /** Resolves when ffmpeg exits cleanly, rejects otherwise. */
  readonly finished: Promise<void>;
}

const exitOf = (child: ChildProcess): Promise<void> =>
  new Promise((resolve, reject) => {
    child.on("error", reject);
    child.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited with code ${code}`))));
  });

/** An H.264 encoder that takes raw RGBA frames on stdin. */
export function openEncoder(file: string, width: number, height: number): Encoder {
  const child = spawn(
    "ffmpeg",
    [
      "-v", "error", "-xerror", "-y",
      "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${width}x${height}`, "-framerate", FRAME_RATE, "-i", "-",
      ...BT709,
      // Adaptive quantisation mode 3 spends bits on dark areas, where the glows would otherwise break into blocks.
      "-c:v", "libx264", "-preset", "medium", "-crf", "14", "-aq-mode", "3", "-g", "60",
      "-movflags", "+faststart", file,
    ],
    { stdio: ["pipe", "inherit", "inherit"] },
  );
  return { stdin: child.stdin!, finished: exitOf(child) };
}

export const ffmpeg = (...args: string[]): void => {
  execFileSync("ffmpeg", ["-v", "error", "-xerror", "-y", ...args], { stdio: ["ignore", "inherit", "inherit"] });
};

export function countFrames(file: string): number {
  const out = execFileSync("ffprobe", [
    "-v", "error", "-select_streams", "v:0", "-count_packets",
    "-show_entries", "stream=nb_read_packets", "-of", "csv=p=0", file,
  ]);
  return Number.parseInt(out.toString(), 10);
}
