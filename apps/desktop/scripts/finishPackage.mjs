// Turns the output of electron-builder into what users get in the "release" folder.
// Usage: node scripts/finishPackage.mjs win|linux

import { cp, mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { create } from "tar";

const desktopFolder = join(import.meta.dirname, "..");
const releaseFolder = join(desktopFolder, "../../release");
const unpackedFolder = join(releaseFolder, "unpacked");

/** Files that Linux has to be able to run. Windows cannot store this, so it is set in the archive. */
const LINUX_EXECUTABLES = new Set([
  "Protonode/Protonode.desktop",
  "Protonode/start.sh",
  "Protonode/app/protonode",
  "Protonode/app/chrome_crashpad_handler",
  "Protonode/app/chrome-sandbox",
]);

const platform = process.argv[2];
if (platform === "win") await finishWindows();
else if (platform === "linux") await finishLinux();
else throw new Error("Usage: node scripts/finishPackage.mjs win|linux");

async function finishWindows() {
  const target = join(releaseFolder, "Protonode-windows");
  // Copied over the old version, not deleted first: users might have saved projects in this folder.
  await cp(join(unpackedFolder, "win-unpacked"), target, { recursive: true });
  console.log(`Finished: ${join(target, "Protonode.exe")}`);
}

async function finishLinux() {
  const stagingFolder = join(unpackedFolder, "linux-archive");
  const appFolder = join(stagingFolder, "Protonode");
  await rm(stagingFolder, { recursive: true, force: true });
  await mkdir(appFolder, { recursive: true });
  await rename(join(unpackedFolder, "linux-unpacked"), join(appFolder, "app"));
  await cp(join(desktopFolder, "build/icon.png"), join(appFolder, "app/icon.png"));
  for (const name of ["Protonode.desktop", "start.sh"]) {
    const content = await readFile(join(desktopFolder, "build/linux", name), "utf8");
    // Linux cannot run scripts with Windows line endings.
    await writeFile(join(appFolder, name), content.replaceAll("\r\n", "\n"));
  }

  const target = join(releaseFolder, "Protonode-linux-x64.tar.gz");
  const found = new Set();
  await create(
    {
      file: target,
      cwd: stagingFolder,
      gzip: true,
      portable: true,
      onWriteEntry: (entry) => {
        const path = entry.path.replaceAll("\\", "/");
        const isExecutable = LINUX_EXECUTABLES.has(path);
        if (isExecutable) found.add(path);
        if (entry.stat) entry.stat.mode = entry.stat.isDirectory() || isExecutable ? 0o755 : 0o644;
      },
    },
    ["Protonode"],
  );

  const missing = [...LINUX_EXECUTABLES].filter((path) => !found.has(path));
  if (missing.length > 0) throw new Error(`Missing in the Linux package: ${missing.join(", ")}`);
  console.log(`Finished: ${target}`);
}
