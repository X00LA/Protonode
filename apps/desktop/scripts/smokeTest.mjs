// Opens a project file with the finished app, adds a node, undoes that and closes the app again.
// Usage: node scripts/smokeTest.mjs <command to start the app> [arguments]

import { strToU8, zipSync } from "fflate";
import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

const TIMEOUT_MS = 30_000;

const [command, ...args] = process.argv.slice(2);
if (!command) throw new Error("Usage: node scripts/smokeTest.mjs <command> [arguments]");

const userData = await mkdtemp(join(tmpdir(), "protonode-smoke-"));
const projectFile = join(userData, "my game.protonode");
await writeFile(projectFile, zipSync({ "protonode.json": strToU8(JSON.stringify(createProject())) }));
// With port 0, the app chooses a free port and writes it to a file in its data folder.
const app = spawn(
  command,
  [...args, "--remote-debugging-port=0", `--user-data-dir=${userData}`, projectFile],
  { stdio: "inherit" },
);
let exitCode = null;
app.on("exit", (code, signal) => (exitCode = code ?? signal));

try {
  const page = await waitFor("the window", findPage);
  const run = await connect(page.webSocketDebuggerUrl);
  const click = (selector) => run(`document.querySelector(${JSON.stringify(selector)}).click()`);
  const hasNodes = (count) => () => run(`document.querySelectorAll(".pn-node").length === ${count}`);

  await waitFor("the toolbar", () => run(`document.querySelector(".pn-toolbar") !== null`));
  await waitFor("the project file", hasNodes(1));
  await click('.pn-palette [data-node-type="character"]');
  await waitFor("the new node", hasNodes(2));
  await click('.pn-toolbar [aria-keyshortcuts="Control+Z"]');
  await waitFor("undo", hasNodes(1));
  void run("window.close()");
  await waitFor("the app to close", () => exitCode !== null, true);
  if (exitCode !== 0) throw new Error(`The app ended with ${exitCode}`);
  console.log("The app starts, works and closes.");
} catch (error) {
  // "::error::" makes GitHub show the message in the overview.
  console.log(`::error::${error.message}`);
  process.exitCode = 1;
  if (exitCode === null) app.kill();
}
await sleep(500);
await rm(userData, { recursive: true, force: true, maxRetries: 5 });
process.exit();

function createProject() {
  const hero = {
    id: "hero",
    type: "character",
    name: "Hero",
    description: "",
    tags: [],
    properties: {},
    images: [],
    position: { x: 0, y: 0 },
  };
  return { formatVersion: 3, id: "test", name: "Test", nodeTypes: [], connectionTypes: [], nodes: [hero], connections: [] };
}

async function findPage() {
  const [port] = (await readFile(join(userData, "DevToolsActivePort"), "utf8")).split("\n");
  const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  return targets.find(({ type }) => type === "page");
}

/** Returns a function that runs JavaScript in the window. */
async function connect(url) {
  const socket = new WebSocket(url);
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = () => reject(new Error("Could not connect to the window"));
  });
  let lastId = 0;
  return (expression) =>
    new Promise((resolve, reject) => {
      const id = ++lastId;
      socket.addEventListener("message", function receive({ data }) {
        const message = JSON.parse(data);
        if (message.id !== id) return;
        socket.removeEventListener("message", receive);
        const { result, exceptionDetails } = message.result;
        if (exceptionDetails) reject(new Error(exceptionDetails.exception?.description ?? exceptionDetails.text));
        else resolve(result.value);
      });
      socket.send(JSON.stringify({ id, method: "Runtime.evaluate", params: { expression } }));
    });
}

/** Repeats `check` until it returns something truthy. Errors count as "not yet". */
async function waitFor(what, check, mayExit = false) {
  const end = Date.now() + TIMEOUT_MS;
  while (Date.now() < end) {
    if (exitCode !== null && !mayExit) throw new Error(`The app ended with ${exitCode} while waiting for ${what}`);
    const result = await Promise.resolve().then(check).catch(() => undefined);
    if (result) return result;
    await sleep(100);
  }
  throw new Error(`Waited too long for ${what}`);
}
