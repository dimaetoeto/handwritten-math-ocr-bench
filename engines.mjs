import fs from 'node:fs';
import {AutoTokenizer, env} from '@huggingface/transformers';
import * as ort from 'onnxruntime-web';
import sharp from 'sharp';
import {createWorker, PSM} from 'tesseract.js';

const SIZE = 384, MAX_TOKENS = 128, START = 1, END = 2;

/** Pix2Text-MFR: an image encoder and a text decoder in ONNX, run through WebAssembly as a browser would. */
const pix2text = async () => {
  const dir = 'models/pix2text-mfr-1.5';
  if (!fs.existsSync(`${dir}/encoder_model.onnx`)) throw new Error(`no model in ${dir}, see README.md`);
  env.allowRemoteModels = false;
  env.localModelPath = 'models';
  const tokenizer = await AutoTokenizer.from_pretrained('pix2text-mfr-1.5', {local_files_only: true});
  const encoder = await ort.InferenceSession.create(`${dir}/encoder_model.onnx`);
  const decoder = await ort.InferenceSession.create(`${dir}/decoder_model.onnx`);
  return {
    read: async (file) => {
      const pixels = await sharp(file).flatten({background: '#fff'}).resize(SIZE, SIZE, {fit: 'fill'}).removeAlpha().raw().toBuffer();
      const input = new Float32Array(3 * SIZE * SIZE);
      for (let i = 0; i < SIZE * SIZE; i++) for (let c = 0; c < 3; c++) input[c * SIZE * SIZE + i] = pixels[i * 3 + c] / 127.5 - 1;
      const {last_hidden_state: hidden} = await encoder.run({pixel_values: new ort.Tensor('float32', input, [1, 3, SIZE, SIZE])});
      const ids = [START];
      while (ids.length <= MAX_TOKENS) {
        const {logits} = await decoder.run({input_ids: new ort.Tensor('int64', BigInt64Array.from(ids, BigInt), [1, ids.length]), encoder_hidden_states: hidden});
        const width = logits.dims[2], from = (ids.length - 1) * width;
        let best = 0;
        for (let v = 1; v < width; v++) if (logits.data[from + v] > logits.data[from + best]) best = v;
        if (best === END) break;
        ids.push(best);
        // the decoder sometimes repeats three tokens forever
        const tail = ids.slice(-12);
        if (ids.length > 30 && tail.every((id, i) => id === tail[i % 3])) break;
      }
      return tokenizer.decode(ids.slice(1), {skip_special_tokens: true}).trim();
    },
  };
};

const tesseract = async () => {
  const worker = await createWorker('eng');
  await worker.setParameters({
    tessedit_pageseg_mode: PSM.SINGLE_LINE,
    tessedit_char_whitelist: '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ+-=*/^()[]|.,<> ',
  });
  return {read: async (file) => (await worker.recognize(file)).data.text.trim(), close: () => worker.terminate()};
};

/** Any service that takes {image: "data:image/png;base64,..."} and answers {text}. Set OCR_ENDPOINT to its address. */
const cloud = async () => {
  const url = process.env.OCR_ENDPOINT;
  if (!url) throw new Error('OCR_ENDPOINT is not set');
  return {
    read: async (file) => {
      const image = `data:image/png;base64,${fs.readFileSync(file).toString('base64')}`;
      const reply = await fetch(url, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({image}), signal: AbortSignal.timeout(20000)});
      if (!reply.ok) throw new Error(`HTTP ${reply.status}`);
      return String((await reply.json()).text ?? '').trim();
    },
  };
};

export const engines = {pix2text, tesseract, cloud};
