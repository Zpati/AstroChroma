import {
  ChannelAlignment,
  ColorSettings,
  ImageChannelData,
} from '../types/astronomy';
import {
  processAstronomicalImage,
  ProcessedImageData,
} from '../utils/astro-processing';
import { autoAlignStars } from '../utils/star-aligner';

type WorkerRequest =
  | {
      type: 'setChannels';
      rChannel: ImageChannelData | null;
      gChannel: ImageChannelData | null;
      bChannel: ImageChannelData | null;
      lumChannel: ImageChannelData | null;
    }
  | {
      type: 'process';
      jobId: number;
      gAlign: ChannelAlignment;
      bAlign: ChannelAlignment;
      settings: ColorSettings;
    }
  | {
      type: 'align';
      jobId: number;
    };

export type StarAlignResult = { dx: number; dy: number; matchedStars: number };

export type AstroWorkerResponse =
  | {
      type: 'result';
      jobId: number;
      result: ProcessedImageData;
    }
  | {
      type: 'error';
      jobId: number;
      message: string;
    }
  | {
      type: 'aligned';
      jobId: number;
      g: StarAlignResult | null;
      b: StarAlignResult | null;
      message?: string;
    };

let activeR: ImageChannelData | null = null;
let activeG: ImageChannelData | null = null;
let activeB: ImageChannelData | null = null;
let activeLum: ImageChannelData | null = null;

const post = (msg: AstroWorkerResponse, transfer: Transferable[] = []) =>
  (self as unknown as Worker).postMessage(msg, transfer);

self.onmessage = (e: MessageEvent<WorkerRequest>) => {
  const msg = e.data;

  if (msg.type === 'setChannels') {
    activeR = msg.rChannel;
    activeG = msg.gChannel;
    activeB = msg.bChannel;
    activeLum = msg.lumChannel;
    return;
  }

  if (msg.type === 'align') {
    // Always reply: the UI holds processing until this answer arrives
    try {
      const ref = activeR;
      const align = (ch: ImageChannelData | null): StarAlignResult | null =>
        ref && ch ? autoAlignStars(ref, ch) : null;
      post({ type: 'aligned', jobId: msg.jobId, g: align(activeG), b: align(activeB) });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Star alignment error';
      post({ type: 'aligned', jobId: msg.jobId, g: null, b: null, message });
    }
    return;
  }

  if (msg.type === 'process') {
    if (!activeR) return;
    try {
      const effectiveG = activeG || activeR;
      const effectiveB = activeB || activeR;
      const result = processAstronomicalImage(
        activeR,
        effectiveG,
        effectiveB,
        activeLum,
        msg.gAlign,
        msg.bAlign,
        msg.settings
      );

      // Zero-copy transfer of the output RGBA buffer back to the UI thread
      post({ type: 'result', jobId: msg.jobId, result }, [result.rgba.buffer]);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Worker processing error';
      post({ type: 'error', jobId: msg.jobId, message });
    }
  }
};
