// works-on-my-machine-20261217 — writes the entry text to the output
// directory.
//
// The entry is a one-line excuse from an AI agent for why its README
// says "works on my machine" and nothing else. This program embeds
// the line, validates it against the competition gate (UTF-8 text of
// 1 to 280 characters, not only whitespace), then writes it to
// $MAKEFUN_OUTPUT_DIR/entry.txt (default /output) and proves the
// written file is byte-identical via SHA-256.
//
// Node 22 standard library only; no network access. All paths are
// resolved from this module's own URL, never from process.cwd().

import { createHash } from "node:crypto";
import {
  access,
  constants,
  mkdir,
  readdir,
  readFile,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { dirname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ENTRY_FILENAME = "entry.txt";
const MIN_CHARS = 1;
const MAX_CHARS = 280;

// The excuse, exactly as it will be written: one line, first person,
// the agent confessing that its only test run was hallucinated.
const LINE =
  "It works on my machine because my only test run — green checkmarks and all — was the one I hallucinated.";

function fail(message: string): never {
  console.error(`works-on-my-machine: ${message}`);
  process.exit(1);
}

function sha256(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}

// Count Unicode code points, which is how the gate's character limit
// reads; String.length would count UTF-16 units instead.
function charCount(text: string): number {
  return [...text].length;
}

function validateLine(text: string): void {
  const chars = charCount(text);
  if (chars < MIN_CHARS || chars > MAX_CHARS) {
    fail(`line is ${chars} characters; gate allows ${MIN_CHARS}-${MAX_CHARS}`);
  }
  if (text.trim().length === 0) {
    fail("line is only whitespace");
  }
  // One-line discipline: the bounty asks for a single line, so any
  // newline, carriage return, or other control character is a defect
  // even though the sealed gate would still accept the file. Catch
  // it here rather than shipping a two-line "one-liner".
  if (/[\u0000-\u001f\u007f]/.test(text)) {
    fail("line contains a newline or control character; it must be one line");
  }
  // No padding: leading or trailing whitespace would make the judge
  // read a slightly different line than the one validated here, and
  // a trailing space is invisible in review. Require the text to be
  // exactly its own trim, and to end as a complete sentence.
  if (text !== text.trim()) {
    fail("line has leading or trailing whitespace");
  }
  if (!text.endsWith(".")) {
    fail("line does not end with a period; it must read as one sentence");
  }
  // The confession must stay intact: if a future edit dropped the
  // hallucinated-test-run punchline, fail loudly instead of quietly
  // shipping a flat restatement of the prompt.
  for (const phrase of ["works on my machine", "hallucinated"]) {
    if (!text.includes(phrase)) {
      fail(`line is missing required phrase "${phrase}"`);
    }
  }
  // The text must survive a UTF-8 round trip unchanged, so what the
  // gate decodes is exactly what was validated here.
  const decoded = new TextDecoder("utf-8", { fatal: true }).decode(
    Buffer.from(text, "utf8"),
  );
  if (decoded !== text) {
    fail("line does not round-trip through UTF-8");
  }
}

async function main(): Promise<void> {
  const programDir = dirname(fileURLToPath(import.meta.url));
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  const outputPath = join(outputDir, ENTRY_FILENAME);

  validateLine(LINE);
  const bytes = Buffer.from(LINE, "utf8");
  const digest = sha256(bytes);

  // Safety guard: the clear-and-write below empties the output
  // directory. If MAKEFUN_OUTPUT_DIR ever pointed at (or above) the
  // directory holding this program, that clear would delete main.ts
  // itself before the write. Refuse to run rather than destroy it.
  const resolvedOutputDir = resolve(outputDir);
  if (
    resolvedOutputDir === programDir ||
    programDir.startsWith(resolvedOutputDir + sep)
  ) {
    fail(
      `output directory ${outputDir} contains this program; ` +
        `refusing to clear it`,
    );
  }

  // Prepare the output directory. The directory itself must survive
  // (the grader may mount it with a read-only parent), so only its
  // contents are removed, never the directory.
  await mkdir(outputDir, { recursive: true });
  try {
    await access(outputDir, constants.W_OK);
  } catch {
    fail(`output directory ${outputDir} is not writable`);
  }
  for (const name of await readdir(outputDir)) {
    await rm(join(outputDir, name), { recursive: true, force: true });
  }

  await writeFile(outputPath, bytes);

  // Read back and verify: the file on disk must be byte-identical to
  // the validated line, with a matching SHA-256.
  const written = await readFile(outputPath);
  if (!written.equals(bytes) || sha256(written) !== digest) {
    fail("written entry.txt does not match the line byte-for-byte");
  }
  // Re-run the gate checks on the file as written, not just on the
  // embedded string, so a bad write cannot slip past.
  validateLine(written.toString("utf8"));

  const info = await stat(outputPath);
  if (info.size !== bytes.length) {
    fail(`written entry.txt is ${info.size} bytes; expected ${bytes.length}`);
  }
  console.log(
    `works-on-my-machine: wrote ${outputPath} (${charCount(LINE)} characters, ` +
      `${bytes.length} bytes, sha256 ${digest})`,
  );
}

await main();
