# handwritten-math-ocr-bench

Compares ways to read handwritten school formulas: a small local model, Tesseract and a cloud endpoint.

I made it to choose formula recognition for an online whiteboard. The question was practical: can a model that runs on the student's device replace a cloud one?

## What I found

December 2026, 32 handwritten formulas from real lessons, 4 printed ones and 4 pictures without a formula. Apple Silicon, Node 26. I compared the answers by eye.

| Engine | Handwritten, exact | Printed, exact | Silent on non-formulas | Median time | p95 |
|---|---|---|---|---|---|
| Cloud vision model (Gemini, with Groq as a fallback) | 25 / 32 | 3 / 4 | 2 / 4 | 2.1 s | 8.4 s |
| [Pix2Text-MFR 1.5](https://huggingface.co/breezedeus/pix2text-mfr-1.5), local, WebAssembly | 14 / 32 | 4 / 4 | 0 / 4 | 0.4 s | 1.0 s |
| tesseract.js 7, local, WebAssembly | 0 / 32 | 0 / 4 | 2 / 4 | 0.01 s | 0.03 s |

- The local model is good on print and too weak on handwriting. It took about 650 MB of memory.
- **Silent errors are the real problem.** The cloud model read `√D = 2√6` as `√24 = 2√6`: it solved the equation and put its own number in place of the letter. Show the result next to the picture and let a person confirm it.
- Handwriting has national habits. An open Russian "4" was read as "y".
- Test pictures without formulas. Both kinds of models invent something for a drawing or a graph.
- Cleaning the picture (black ink on white, no grid) made the local model slightly worse: 12 / 32.

This is a small sample of one person's handwriting, so treat it as a direction and not as a ranking. The pictures are not published, because they come from lessons.

## Quick start

You need Node 20 or newer.

```bash
npm install
npm run example
npm run bench
```

`npm run example` draws four test pictures. The benchmark then runs Tesseract on them. On these pictures the scores mean nothing, they only show the output.

## Your own pictures

Put PNG files into `samples/` and describe them in `samples/manifest.json`:

```json
[
  {"file": "a1.png", "latex": "x^{2} + 3 = 7"},
  {"file": "drawing.png", "latex": null}
]
```

`null` means that there is no formula, and the right answer is silence.

To add the local model, download six files (about 120 MB, MIT licence):

```bash
mkdir -p models/pix2text-mfr-1.5 && cd models/pix2text-mfr-1.5 && for f in config.json tokenizer.json tokenizer_config.json special_tokens_map.json encoder_model.onnx decoder_model.onnx; do curl -fLO "https://huggingface.co/breezedeus/pix2text-mfr-1.5/resolve/main/$f"; done
```

Then run `node bench.mjs --engines tesseract,pix2text`. For a cloud service set `OCR_ENDPOINT` to an address that takes `{"image": "data:image/png;base64,..."}` and answers `{"text": "..."}`, and add the engine `cloud`.

## Limits

- The scorer compares the spelling of formulas, not their meaning: `x+3` and `3+x` are different for it.
- The published table was scored by eye, so the automatic score can differ a little.

## Licence

[MIT](LICENSE). Much of the code was written by AI coding agents (Claude Code and Codex) under my direction.

## По-русски

Сравнение способов читать рукописные школьные формулы. Вывод: небольшая локальная модель хорошо читает печатный текст, но для почерка слаба, а облачная иногда молча подставляет свой ответ. Снимки с уроков не выложены.
