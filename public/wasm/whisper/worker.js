import { env, pipeline } from "./transformers.min.js";

env.allowLocalModels = false;
env.allowRemoteModels = true;
env.useBrowserCache = true;

if (env.backends && env.backends.onnx && env.backends.onnx.wasm) {
  env.backends.onnx.wasm.wasmPaths = "/wasm/whisper/";
  env.backends.onnx.wasm.numThreads = self.crossOriginIsolated
    ? Math.min(4, Math.max(1, (self.navigator && self.navigator.hardwareConcurrency) || 2))
    : 1;
}

const pipelines = new Map();

async function getTranscriber(modelId, requestId) {
  const existing = pipelines.get(modelId);
  if (existing) {
    return existing;
  }

  const fileTotals = new Map();
  const fileLoaded = new Map();

  const loader = pipeline("automatic-speech-recognition", modelId, {
    dtype: {
      encoder_model: "q8",
      decoder_model_merged: "q8",
    },
    device: "wasm",
    progress_callback: (info) => {
      if (!info || typeof info !== "object") return;
      const file = typeof info.file === "string" ? info.file : "";
      if (file && typeof info.total === "number" && info.total > 0) {
        fileTotals.set(file, info.total);
      }
      if (file && typeof info.loaded === "number") {
        fileLoaded.set(file, info.loaded);
      }

      let overall = typeof info.progress === "number" ? info.progress : null;
      if (fileTotals.size > 0) {
        let totalSum = 0;
        let loadedSum = 0;
        for (const [f, tot] of fileTotals.entries()) {
          totalSum += tot;
          loadedSum += Math.min(tot, fileLoaded.get(f) || 0);
        }
        if (totalSum > 0) {
          overall = Math.round((loadedSum / totalSum) * 100);
        }
      }

      self.postMessage({
        type: "progress",
        id: requestId,
        stage: "loading",
        file,
        status: info.status || "progress",
        progress: overall !== null ? Math.max(0, Math.min(100, Math.round(overall))) : null,
      });
    },
  });

  pipelines.set(modelId, loader);
  try {
    return await loader;
  } catch (err) {
    pipelines.delete(modelId);
    throw err;
  }
}

self.addEventListener("message", async (event) => {
  const msg = event.data;
  if (!msg || typeof msg !== "object") return;

  if (msg.type === "transcribe") {
    const { id, audio, modelId = "onnx-community/whisper-tiny", language = "auto" } = msg;
    try {
      self.postMessage({
        type: "progress",
        id,
        stage: "loading",
        file: "",
        status: "init",
        progress: 0,
      });

      const transcriber = await getTranscriber(modelId, id);

      self.postMessage({
        type: "progress",
        id,
        stage: "transcribing",
        file: "",
        status: "running",
        progress: 100,
      });

      const isEnglishOnly = modelId.endsWith(".en");
      const options = {
        return_timestamps: true,
        chunk_length_s: 30,
        stride_length_s: 5,
        ...(isEnglishOnly
          ? {}
          : {
              task: "transcribe",
              ...(language && language !== "auto" ? { language } : {}),
            }),
      };

      const pcm = audio instanceof Float32Array ? audio : new Float32Array(audio);
      const output = await transcriber(pcm, options);
      const single = Array.isArray(output) ? output[0] : output;

      self.postMessage({
        type: "result",
        id,
        text: typeof single?.text === "string" ? single.text.trim() : "",
        chunks: Array.isArray(single?.chunks) ? single.chunks : [],
      });
    } catch (err) {
      self.postMessage({
        type: "error",
        id,
        error: err instanceof Error ? err.message : String(err || "Whisper transcription failed."),
      });
    }
  }
});
