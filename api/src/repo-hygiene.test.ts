import { execFileSync, spawnSync } from "node:child_process";
import {
  accessSync,
  constants,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readlinkSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";

const API_ROOT = path.resolve(import.meta.dirname, "..");
const MONOREPO_ROOT = path.resolve(API_ROOT, "..");

describe("repo hygiene", () => {
  it("configures lefthook pre-push to pass git ref lines over stdin", () => {
    const content = readFileSync(path.join(MONOREPO_ROOT, "lefthook.yml"), "utf8");
    const prePushSection = content.split(/^pre-push:\s*$/m)[1] ?? "";

    expect(prePushSection).toContain("scripts/check-branch-push.sh");
    expect(prePushSection).toContain("use_stdin: true");
  });

  it("passes --ignore-scripts in Dockerfile prod-deps stage", () => {
    const content = readFileSync(path.join(API_ROOT, "Dockerfile"), "utf8");
    const prodDepsStage = content
      .split(/^(?=FROM\s)/m)
      .find(stage => /^FROM\s+\S+\s+AS\s+prod-deps\b/m.test(stage)) ?? "";

    expect(prodDepsStage).toContain("--ignore-scripts");
  });

  it("ignores .worktrees/ in root .gitignore", () => {
    const lines = readFileSync(path.join(MONOREPO_ROOT, ".gitignore"), "utf8").split(/\r?\n/);

    expect(lines).toContain(".worktrees/");
  });

  it("provides an executable, syntactically valid scripts/worktree.sh that manages symlinked worktrees", () => {
    const scriptPath = path.join(MONOREPO_ROOT, "scripts/worktree.sh");
    accessSync(scriptPath, constants.X_OK);
    execFileSync("bash", ["-n", scriptPath], { stdio: "pipe" });

    const helpOutput = execFileSync(scriptPath, ["--help"], { encoding: "utf8" });
    expect(helpOutput).toContain("add");
    expect(helpOutput).toContain("detach");
    expect(helpOutput).toContain("rm");

    const tempRepo = realpathSync(mkdtempSync(path.join(os.tmpdir(), "movie-list-worktree-test-")));
    try {
      const git = (...args: string[]) =>
        execFileSync("git", args, { cwd: tempRepo, encoding: "utf8" }).trim();

      git("init", "-b", "main");
      git("config", "user.name", "Test User");
      git("config", "user.email", "test@example.com");
      mkdirSync(path.join(tempRepo, "api"), { recursive: true });
      mkdirSync(path.join(tempRepo, "mobile"), { recursive: true });
      writeFileSync(path.join(tempRepo, "README.md"), "# test\n");
      writeFileSync(path.join(tempRepo, "api/README.md"), "# api\n");
      writeFileSync(path.join(tempRepo, "mobile/README.md"), "# mobile\n");
      git("add", "README.md", "api/README.md", "mobile/README.md");
      git("commit", "-m", "init");

      const apiNodeModules = path.join(tempRepo, "api/node_modules");
      const mobileNodeModules = path.join(tempRepo, "mobile/node_modules");
      mkdirSync(apiNodeModules);
      mkdirSync(mobileNodeModules);
      writeFileSync(path.join(apiNodeModules, ".marker"), "keep-api\n");
      writeFileSync(path.join(mobileNodeModules, ".marker"), "keep-mobile\n");

      // Invalid slugs must be rejected
      for (const badSlug of ["", "../escape", "foo/bar", "a..b"]) {
        expect(() =>
          execFileSync(scriptPath, ["detach", badSlug], { cwd: tempRepo, stdio: "pipe" }),
        ).toThrow();
      }

      // add with omitted slug derives safe slug by replacing "/" with "-"
      execFileSync(scriptPath, ["add", "feat/demo", "HEAD"], { cwd: tempRepo, stdio: "pipe" });
      const addedWt = path.join(tempRepo, ".worktrees", "feat-demo");
      expect(existsSync(addedWt)).toBe(true);
      expect(
        execFileSync("git", ["symbolic-ref", "--short", "HEAD"], { cwd: addedWt, encoding: "utf8" }).trim(),
      ).toBe("feat/demo");
      expect(lstatSync(path.join(addedWt, "api/node_modules")).isSymbolicLink()).toBe(true);
      expect(readlinkSync(path.join(addedWt, "api/node_modules"))).toBe(apiNodeModules);
      expect(lstatSync(path.join(addedWt, "mobile/node_modules")).isSymbolicLink()).toBe(true);
      expect(readlinkSync(path.join(addedWt, "mobile/node_modules"))).toBe(mobileNodeModules);

      // detach invoked from inside a linked worktree still targets main repo root
      execFileSync(scriptPath, ["detach", "spike-1", "HEAD"], { cwd: addedWt, stdio: "pipe" });
      const detachedWt = path.join(tempRepo, ".worktrees", "spike-1");
      expect(existsSync(detachedWt)).toBe(true);
      expect(() =>
        execFileSync("git", ["symbolic-ref", "--quiet", "HEAD"], { cwd: detachedWt, stdio: "pipe" }),
      ).toThrow();
      expect(lstatSync(path.join(detachedWt, "api/node_modules")).isSymbolicLink()).toBe(true);
      expect(readlinkSync(path.join(detachedWt, "api/node_modules"))).toBe(apiNodeModules);

      // add existing branch with explicit slug warns that [base] is ignored
      git("branch", "feat/existing", "HEAD");
      const existingAdd = spawnSync(scriptPath, ["add", "feat/existing", "HEAD", "existing-copy"], {
        cwd: tempRepo,
        encoding: "utf8",
      });
      expect(existingAdd.status).toBe(0);
      expect(existingAdd.stderr).toContain("ignoring base");
      const existingCopyWt = path.join(tempRepo, ".worktrees", "existing-copy");
      expect(existsSync(existingCopyWt)).toBe(true);
      expect(
        execFileSync("git", ["symbolic-ref", "--short", "HEAD"], { cwd: existingCopyWt, encoding: "utf8" }).trim(),
      ).toBe("feat/existing");
      expect(lstatSync(path.join(existingCopyWt, "api/node_modules")).isSymbolicLink()).toBe(true);

      // rm refuses to delete an unregistered directory or its node_modules symlink
      const fakeWt = path.join(tempRepo, ".worktrees", "not-a-worktree");
      mkdirSync(path.join(fakeWt, "api"), { recursive: true });
      const fakeNodeModules = path.join(fakeWt, "api/node_modules");
      symlinkSync(apiNodeModules, fakeNodeModules);
      const fakeRm = spawnSync(scriptPath, ["rm", "not-a-worktree"], {
        cwd: tempRepo,
        encoding: "utf8",
      });
      expect(fakeRm.status).not.toBe(0);
      expect(existsSync(fakeWt)).toBe(true);
      expect(lstatSync(fakeNodeModules).isSymbolicLink()).toBe(true);
      expect(readlinkSync(fakeNodeModules)).toBe(apiNodeModules);

      // rm removes worktrees cleanly while preserving root package node_modules
      execFileSync(scriptPath, ["rm", "feat-demo", "spike-1", "existing-copy"], {
        cwd: tempRepo,
        stdio: "pipe",
      });
      expect(existsSync(addedWt)).toBe(false);
      expect(existsSync(detachedWt)).toBe(false);
      expect(existsSync(existingCopyWt)).toBe(false);
      expect(readFileSync(path.join(apiNodeModules, ".marker"), "utf8")).toBe("keep-api\n");
      expect(readFileSync(path.join(mobileNodeModules, ".marker"), "utf8")).toBe("keep-mobile\n");
    }
    finally {
      rmSync(tempRepo, { recursive: true, force: true });
    }
  });
});
