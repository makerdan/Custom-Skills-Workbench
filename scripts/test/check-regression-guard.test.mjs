import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const scriptPath = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../check-regression-guard.mjs",
);
const repoRoot = path.resolve(path.dirname(scriptPath), "..");

function withTempDir(run) {
  const directory = mkdtempSync(path.join(os.tmpdir(), "regression-guard-"));
  try {
    run(directory);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

function plan(contents, metadata = "<!-- regression-guard: required -->") {
  return `${metadata}
# Test task

## What & Why
A task summary.

## Done looks like
- A concrete outcome.

## Pre-existing failures to ignore
- None.

## Validation
- Run the unit tests.

## Regression Guard
${contents}

## Relevant files
- artifacts/api-server/src/routes/example.ts
`;
}

function withoutGuard(contents) {
  return contents.replace(
    /^## Regression Guard\s*\n[\s\S]*?(?=^## Relevant files\s*$)/m,
    "",
  );
}

function invoke(cwd, args = [], extraEnv = {}) {
  const env = { ...process.env };
  delete env.TASK_PLAN_FILE;
  return spawnSync(process.execPath, [scriptPath, ...args], {
    cwd,
    encoding: "utf8",
    env: { ...env, ...extraEnv },
  });
}

function invokeStdin(cwd, contents) {
  return spawnSync(process.execPath, [scriptPath, "--stdin"], {
    cwd, input: contents, encoding: "utf8", timeout: 15000,
  });
}

function assertPassed(result) {
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
}

function assertFailed(result, message) {
  assert.equal(result.status, 1, `${result.stdout}\n${result.stderr}`);
  assert.match(result.stderr, message);
}

const validTemplate = `**Covers:** A backend route receives an invalid upload and must reject it without saving data.
**Test location:** artifacts/api-server/test/routes.test.ts
**What it checks:** Asserts the response is a validation error and no upload record or object is persisted.`;

test("accepts a compliant, layer-appropriate template declaration", () => {
  withTempDir((directory) => {
    const file = path.join(directory, "plan.md");
    writeFileSync(file, plan(validTemplate));
    assertPassed(invoke(directory, [], { TASK_PLAN_FILE: file }));
  });
});

test("rejects malformed, incomplete, and placeholder declarations", () => {
  withTempDir((directory) => {
    const file = path.join(directory, "plan.md");
    writeFileSync(file, plan("**Covers:** TBD"));
    const result = invoke(directory, [], { TASK_PLAN_FILE: file });
    assertFailed(result, /expected exactly one \*\*Test location:\*\* field/);
    assert.match(result.stderr, /placeholder/i);
  });
});

test("accepts the canonical N/A reason categories and rejects vague reasons", () => {
  withTempDir((directory) => {
    const file = path.join(directory, "plan.md");
    const validReasons = [
      "This race condition requires genuine wall-clock timing because fake timers cannot reproduce the concurrent scheduler behavior involved.",
      "The failure depends on unmockable external API behavior from a live third-party service that cannot be faithfully reproduced in the local test harness.",
      "This visual regression has no deterministic pixel assertion because the project has no screenshot or pixel-diff infrastructure.",
      "The feature is removed entirely and its code path is gone, so there is no remaining behavior that an automated test could guard.",
    ];
    for (const reason of validReasons) {
      writeFileSync(file, plan(`**N/A**\n**Why N/A:** ${reason}`));
      assertPassed(invoke(directory, [], { TASK_PLAN_FILE: file }));
    }

    writeFileSync(file, plan(`**N/A**
**Why N/A:** It is hard to test.`));
    assertFailed(invoke(directory, [], { TASK_PLAN_FILE: file }), /supported exception category/);
  });
});

test("accepts a concrete self-satisfying declaration and rejects a placeholder", () => {
  withTempDir((directory) => {
    const file = path.join(directory, "plan.md");
    writeFileSync(
      file,
      plan("**Self-satisfying** — the deliverable is the guard script and its automated regression tests."),
    );
    assertPassed(invoke(directory, [], { TASK_PLAN_FILE: file }));

    writeFileSync(file, plan("**Self-satisfying** — TODO"));
    assertFailed(invoke(directory, [], { TASK_PLAN_FILE: file }), /concrete, non-placeholder/);
  });
});

test("rejects duplicate and mixed exception declarations through file and stdin inputs", () => {
  const self = "**Self-satisfying** — the deliverable is the checker and its concrete regression assertions.";
  const why = "**Why N/A:** The feature is removed entirely and its code path is gone, leaving no behavior to guard.";
  const invalid = [
    [`${self}\n${self}`, /duplicate Self-satisfying or N\/A/],
    [`**N/A**\n**N/A**\n${why}`, /duplicate Self-satisfying or N\/A/],
    [`${self}\n${why}`, /only one declaration form/],
    [`${self}\n**N/A**\n${why}`, /only one declaration form/],
    [`${self}\n${validTemplate}`, /only one declaration form/],
    [`**N/A**\n${why}\n${validTemplate}`, /only one declaration form/],
    [`**N/A**\n${why}\n${why}`, /one specific/],
    ["**Self-satisfying**\nA missing delimiter is not a valid declaration.", /concrete, non-placeholder/],
    [`**N/A** inline reason\n${why}`, /must be standalone/],
  ];
  withTempDir((directory) => {
    const file = path.join(directory, "plan.md");
    for (const [guard, diagnostic] of invalid) {
      const contents = plan(guard);
      writeFileSync(file, contents);
      assertFailed(invoke(directory, [], { TASK_PLAN_FILE: file }), diagnostic);
      assertFailed(invokeStdin(directory, contents), diagnostic);
      assert.equal(readFileSync(file, "utf8"), contents);
    }
  });
});

test("stdin uses the same structural rules and ignores unrelated plan discovery", () => {
  withTempDir((directory) => {
    for (const contents of [
      plan(validTemplate),
      plan("**Self-satisfying** — the deliverable is the checker and its concrete regression assertions."),
      plan("**N/A**\n**Why N/A:** The feature is removed entirely and its code path is gone, leaving no behavior to guard."),
      withoutGuard(plan("", "<!-- regression-guard: not-applicable -->")),
    ]) {
      assertPassed(invokeStdin(directory, contents));
    }
    for (const [guard, diagnostic] of [
      [`${validTemplate}\n**Covers:** Another recurrence.`, /exactly one \*\*Covers/],
      [validTemplate.replace("artifacts/api-server/test/routes.test.ts", "foo"), /relative test file/],
      ["**N/A**\n**Why N/A:** x", /supported exception category/],
    ]) {
      assertFailed(invokeStdin(directory, plan(guard)), diagnostic);
    }
    assertFailed(invokeStdin(directory, "x".repeat(1024 * 1024 + 1)), /read limit/);
  });
});

test("recognizes actual Python test/check filenames without accepting arbitrary Python source", () => {
  withTempDir((directory) => {
    for (const file of ["scripts/failure_gate/tests_unified.py", "scripts/failure_gate/tests.py",
                        "scripts/test_guard.py"]) {
      assertPassed(invokeStdin(directory, plan(validTemplate)
        .replace("artifacts/api-server/test/routes.test.ts", file)
        .replace("artifacts/api-server/src/routes/example.ts", "scripts/failure_gate/unified.py")));
    }
    assertFailed(invokeStdin(directory, plan(validTemplate)
      .replace("artifacts/api-server/test/routes.test.ts", "scripts/failure_gate/unified.py")
      .replace("artifacts/api-server/src/routes/example.ts", "scripts/failure_gate/unified.py")), /relative test file/);
    assertFailed(invokeStdin(directory, plan(`${validTemplate}\nExcluded: Unrelated exception rationale.`)),
      /not mixed with a declaration/);
  });
});

test("uses explicit exclusion metadata and never classifies from title keywords", () => {
  withTempDir((directory) => {
    const file = path.join(directory, "plan.md");
    writeFileSync(
      file,
      withoutGuard(plan("", "<!-- regression-guard: not-applicable -->")),
    );
    assertPassed(invoke(directory, [], { TASK_PLAN_FILE: file }));

    writeFileSync(
      file,
      withoutGuard(plan("", "")).replace("# Test task", "# Fix a broken workflow"),
    );
    assertFailed(invoke(directory, [], { TASK_PLAN_FILE: file }), /missing Planner applicability metadata/);

    writeFileSync(file, plan("**Covers:** TODO", "<!-- regression-guard: not-applicable -->"));
    assertFailed(invoke(directory, [], { TASK_PLAN_FILE: file }), /placeholder/i);
  });
});

test("validation is read-only and rejects retired mutation modes", () => {
  withTempDir((directory) => {
    const file = path.join(directory, "plan.md");
    writeFileSync(file, plan("", "<!-- regression-guard: required -->").replace(
      "## Regression Guard\n",
      "",
    ));
    const before = readFileSync(file, "utf8");
    assertFailed(
      invoke(directory, [], { TASK_PLAN_FILE: file }),
      /missing ## Regression Guard section/,
    );
    assert.equal(readFileSync(file, "utf8"), before);

    for (const retiredMode of ["--fix-stub", "--stubs-only"]) {
      assertFailed(invoke(directory, [retiredMode], { TASK_PLAN_FILE: file }), /usage:/);
      assert.equal(readFileSync(file, "utf8"), before);
    }
  });
});

test("deferrals are rejected until a real committed-follow-up route is supported", () => {
  withTempDir((directory) => {
    const file = path.join(directory, "plan.md");
    writeFileSync(
      file,
      plan(validTemplate.replace(
        "artifacts/api-server/test/routes.test.ts",
        "Deferred to task #123 (accepted) — add the route regression case.",
      )),
    );
    assertFailed(
      invoke(directory, [], { TASK_PLAN_FILE: file }),
      /deferral unsupported: this project has no verified committed-follow-up and authorization route/,
    );
  });
});

test("rejects a test location in a different affected artifact", () => {
  withTempDir((directory) => {
    const file = path.join(directory, "plan.md");
    writeFileSync(
      file,
      plan(validTemplate.replace(
        "artifacts/api-server/test/routes.test.ts",
        "artifacts/skills-workbench/src/lib/example.test.mjs",
      )),
    );
    assertFailed(invoke(directory, [], { TASK_PLAN_FILE: file }), /affected artifact/);
  });
});

test("allows an e2e test for a regression that crosses artifact boundaries", () => {
  withTempDir((directory) => {
    const file = path.join(directory, "plan.md");
    const crossLayerPlan = plan(
      validTemplate.replace(
        "artifacts/api-server/test/routes.test.ts",
        "artifacts/e2e/upload-flow.spec.ts",
      ),
    ).replace(
      "- artifacts/api-server/src/routes/example.ts",
      "- artifacts/api-server/src/routes/example.ts\n- artifacts/skills-workbench/src/lib/upload.ts",
    );
    writeFileSync(file, crossLayerPlan);
    assertPassed(invoke(directory, [], { TASK_PLAN_FILE: file }));
  });
});

test("enforces Regression Guard section ordering", () => {
  withTempDir((directory) => {
    const file = path.join(directory, "plan.md");
    const contents = plan(validTemplate);
    const guardStart = contents.indexOf("## Regression Guard");
    const relevantStart = contents.indexOf("## Relevant files");
    writeFileSync(
      file,
      `${contents.slice(0, guardStart)}${contents.slice(relevantStart)}\n${contents.slice(
        guardStart,
        relevantStart,
      )}`,
    );
    assertFailed(invoke(directory, [], { TASK_PLAN_FILE: file }), /before ## Relevant files/);
  });
});

test("TASK_PLAN_FILE rejects empty, non-Markdown, missing, and directory paths", () => {
  withTempDir((directory) => {
    assertFailed(invoke(directory, [], { TASK_PLAN_FILE: "" }), /set but empty/);
    assertFailed(invoke(directory, [], { TASK_PLAN_FILE: "plan.txt" }), /must end in \.md/);
    assertFailed(invoke(directory, [], { TASK_PLAN_FILE: "missing.md" }), /does not exist/);
    mkdirSync(path.join(directory, "folder"));
    assertFailed(invoke(directory, [], { TASK_PLAN_FILE: "folder.md" }), /does not exist/);
    assertFailed(invoke(directory, [], { TASK_PLAN_FILE: "folder" }), /must end in \.md/);
  });
});

test("scoped validation checks only TASK_PLAN_FILE without editing either plan", () => {
  withTempDir((directory) => {
    const active = path.join(directory, "active.md");
    const unrelated = path.join(directory, "unrelated.md");
    writeFileSync(active, withoutGuard(plan("", "<!-- regression-guard: required -->")));
    writeFileSync(unrelated, withoutGuard(plan("", "<!-- regression-guard: required -->")));
    const activeBefore = readFileSync(active, "utf8");
    const unrelatedBefore = readFileSync(unrelated, "utf8");

    assertFailed(invoke(directory, [], { TASK_PLAN_FILE: "active.md" }), /missing ## Regression Guard/);
    assert.equal(readFileSync(active, "utf8"), activeBefore);
    assert.equal(readFileSync(unrelated, "utf8"), unrelatedBefore);
  });
});

test("default mode scans tracked task-shaped Markdown without title-based classification", () => {
  withTempDir((directory) => {
    execFileSync("git", ["init", "-q"], { cwd: directory });
    const file = path.join(directory, "docs", "plans", "fix-workflow.md");
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(
      file,
      `<!-- regression-guard: required -->
# Cosmetic title with no signal words

## What & Why
This task changes an existing behavior.

## Done looks like
- It is guarded.
`,
    );
    execFileSync("git", ["add", "docs/plans/fix-workflow.md"], { cwd: directory });
    assertFailed(invoke(directory), /missing ## Regression Guard section/);
  });
});

test("root validation commands run only read-only Regression Guard checks", () => {
  const packageJson = JSON.parse(
    readFileSync(path.join(repoRoot, "package.json"), "utf8"),
  );
  assert.equal(packageJson.scripts["regression-guard"], "node scripts/check-regression-guard.mjs");
  assert.doesNotMatch(packageJson.scripts["regression-guard"], /fix-stub|stubs-only/);
  for (const command of ["test", "typecheck"]) {
    assert.match(packageJson.scripts[command], /pnpm run regression-guard/);
  }
  assert.match(packageJson.scripts.build, /pnpm run typecheck/);
  assert.match(packageJson.scripts.test, /@workspace\/scripts run test/);
});

test("plan validation contains no writer path and standalone temp plans still work", () => {
  const guardSource = readFileSync(
    path.join(repoRoot, "scripts", "check-regression-guard.mjs"),
    "utf8",
  );
  assert.doesNotMatch(guardSource, /run_writer\.py|writeFileSync|--write-stdin/);
  withTempDir((directory) => {
    const file = path.join(directory, "plan.md");
    writeFileSync(file, plan(validTemplate));
    assertPassed(invoke(directory, [], { TASK_PLAN_FILE: file }));
  });
});

test("generated and build-output package writers share the Failure Gate lock", () => {
  const packageScripts = [
    ["package.json", ["typecheck:libs"]],
    ["lib/api-spec/package.json", ["codegen"]],
    ["lib/api-zod/package.json", ["build"]],
    ["scripts/package.json", ["typecheck"]],
    ["artifacts/api-server/package.json", ["build", "test", "typecheck"]],
    ["artifacts/skills-workbench/package.json", ["build", "typecheck"]],
    ["artifacts/mockup-sandbox/package.json", ["build", "typecheck"]],
  ];
  for (const [packagePath, scriptNames] of packageScripts) {
    const scripts = JSON.parse(
      readFileSync(path.join(repoRoot, packagePath), "utf8"),
    ).scripts;
    for (const scriptName of scriptNames) {
      assert.match(
        scripts[scriptName],
        /run_writer\.py|run_codegen\.py/,
        `${packagePath} ${scriptName} must use the shared writer lock`,
      );
    }
  }

  const pluginSource = readFileSync(
    path.join(repoRoot, "artifacts", "mockup-sandbox", "mockupPreviewPlugin.ts"),
    "utf8",
  );
  assert.match(pluginSource, /generateMockupComponents\.mjs/);
  assert.match(pluginSource, /run_writer\.py/);
  assert.match(pluginSource, /--mkdir/);
});

test("direct Orval and Canvas generation cannot write accepted output outside the lock", () => {
  const orvalSource = readFileSync(
    path.join(repoRoot, "lib", "api-spec", "orval.config.ts"),
    "utf8",
  );
  const codegenSource = readFileSync(
    path.join(repoRoot, "scripts", "failure_gate", "run_codegen.py"),
    "utf8",
  );
  const generatorSource = readFileSync(
    path.join(repoRoot, "artifacts", "mockup-sandbox", "generateMockupComponents.mjs"),
    "utf8",
  );
  const pluginSource = readFileSync(
    path.join(repoRoot, "artifacts", "mockup-sandbox", "mockupPreviewPlugin.ts"),
    "utf8",
  );
  const gitignore = readFileSync(path.join(repoRoot, ".gitignore"), "utf8");
  const writerSource = readFileSync(
    path.join(repoRoot, "scripts", "failure_gate", "run_writer.py"),
    "utf8",
  );

  assert.match(orvalSource, /WORKSPACE_ORVAL_STAGE_ID/);
  assert.match(orvalSource, /workspace: apiClientStage/);
  assert.match(orvalSource, /workspace: apiZodStage/);
  assert.match(orvalSource, /copyFileSync\(path\.join\(source, "index\.ts"\)/);
  assert.match(orvalSource, /target: "generated"/);
  assert.match(orvalSource, /"api-client-react",\s+"dist"/);
  assert.match(orvalSource, /"api-zod",\s+"dist"/);
  assert.match(codegenSource, /promote_staged_outputs\(ROOT, stage_id\)/);
  assert.match(codegenSource, /with writer_lock\(ROOT \/ "\.failure-gate"\)/);
  assert.match(gitignore, /^\s*dist\s*$/m);

  assert.match(generatorSource, /run_writer\.py/);
  assert.match(generatorSource, /--failure-gate-writer-worker/);
  assert.match(generatorSource, /--verify-lock-fd/);
  assert.match(generatorSource, /writeFileSync\(outputPath, source\)/);
  assert.match(pluginSource, /FAILURE_GATE_WRITER_FD/);
  assert.match(pluginSource, /writerStdio\(fd\)/);
  assert.match(writerSource, /inherited_writer_lock/);
  assert.match(writerSource, /pass_fds=\(fd,\)/);
});
