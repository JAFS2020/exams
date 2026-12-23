import { env, type FeatureExtractionPipeline, pipeline } from '@huggingface/transformers';
import runtimeUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';

env.allowRemoteModels = false;
env.allowLocalModels = true;
env.localModelPath = import.meta.env.BASE_URL;
const runtime = env.backends.onnx.wasm!;
// From this site, not from the servers of another company.
runtime.wasmPaths = { wasm: runtimeUrl };
runtime.numThreads = 1;

let model: Promise<FeatureExtractionPipeline> | undefined;

/** Loads the model the first time. A failure can be tried again. */
export function openModel(
  onProgress: (percent: number) => void,
): Promise<FeatureExtractionPipeline> {
  model ??= pipeline('feature-extraction', 'model', {
    dtype: 'q8',
    device: 'wasm',
    progress_callback: (step) => {
      if (step.status === 'progress' && step.file.endsWith('.onnx')) onProgress(step.progress);
    },
  }).catch((error: unknown) => {
    model = undefined;
    throw error;
  });
  return model;
}
