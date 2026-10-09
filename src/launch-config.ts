import * as fs from "fs/promises";
import * as path from "path";
import * as os from "os";

export type ConfigKind = "tab" | "launch";

export interface LaunchConfigEntry {
  name: string;
  fileName: string;
  kind: ConfigKind;
}

function getConfigDirs(): Array<{
  dir: string;
  kind: ConfigKind;
  ext: RegExp;
}> {
  const home = os.homedir();
  const isWindows = process.platform === "win32";

  if (isWindows) {
    const appData =
      process.env.APPDATA ?? path.join(home, "AppData", "Roaming");
    const warpData = path.join(appData, "Warp", "Warp", "data");
    return [
      { dir: path.join(warpData, "tab_configs"), kind: "tab", ext: /\.toml$/i },
      {
        dir: path.join(warpData, "launch_configurations"),
        kind: "launch",
        ext: /\.ya?ml$/i,
      },
    ];
  }

  return [
    {
      dir: path.join(home, ".warp", "tab_configs"),
      kind: "tab",
      ext: /\.toml$/i,
    },
    {
      dir: path.join(home, ".warp", "launch_configurations"),
      kind: "launch",
      ext: /\.ya?ml$/i,
    },
  ];
}

function parseName(
  contents: string,
  kind: ConfigKind,
  fallback: string,
): string {
  if (kind === "tab") {
    const match = contents.match(/^name\s*=\s*["'](.+?)["']/m);
    return match ? match[1] : fallback;
  }
  // YAML launch config
  const match = contents.match(/^name:\s*(.+)$/m);
  return match ? match[1].trim() : fallback;
}

export async function scanLaunchConfigs(): Promise<LaunchConfigEntry[]> {
  const sources = getConfigDirs();
  const results: LaunchConfigEntry[] = [];

  for (const { dir, kind, ext } of sources) {
    let files: string[];
    try {
      files = await fs.readdir(dir);
    } catch {
      continue; // directory doesn't exist
    }

    for (const file of files) {
      if (!ext.test(file)) {
        continue;
      }
      try {
        const contents = await fs.readFile(path.join(dir, file), "utf-8");
        const fallback = path.basename(file, path.extname(file));
        const name = parseName(contents, kind, fallback);
        results.push({ name, fileName: file, kind });
      } catch {
        // skip unreadable files
      }
    }
  }

  return results;
}
