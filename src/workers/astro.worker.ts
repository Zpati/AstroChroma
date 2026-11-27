import {
  ChannelAlignment,
  ColorSettings,
  ImageChannelData,
} from '../types/astronomy';
import {
  processAstronomicalImage,
  ProcessedImageData,
} from '../utils/astro-processing';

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
    };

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
    };

let activeR: ImageChannelData | null = null;
let activeG: ImageChannelData | null = null;
let activeB: ImageChannelData | null = null;
let activeLum: ImageChannelData | null = null;

self.onmessage = (e: MessageEvent<WorkerRequest>) => {
  const msg = e.data;

  if (msg.type === 'setChannels') {
    activeR = msg.rChannel;
    activeG = msg.gChannel;
    activeB = msg.bChannel;
    activeLum = msg.lumChannel;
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
      (self as unknown as Worker).postMessage(
        {
          type: 'result',
          jobId: msg.jobId,
          result,
        } satisfies AstroWorkerResponse,
        [result.rgba.buffer]
      );
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Worker processing error';
      (self as unknown as Worker).postMessage({
        type: 'error',
        jobId: msg.jobId,
        message,
      } satisfies AstroWorkerResponse);
    }
  }
};
