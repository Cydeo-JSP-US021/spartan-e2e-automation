#!/usr/bin/env node
/**
 * Validates the Antigravity CLI agentic framework configuration in this workspace:
 *  - AGENTS.md & .agents/rules/*.md frontmatter (strict snake_case trigger checks)
 *  - .agents/agents/<name>/agent.md frontmatter (required keys & no unverified tools list)
 *  - .agents/skills/<name>/SKILL.md frontmatter
 *  - .agents/hooks.json schema + dry-run stdin/stdout check of hook scripts
 *  - .agents/workflows/*.py Python syntax check (supports top-level `await`)
 *  - tests/seed.spec.ts and specs/ presence
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const errors = [];
const checks = [];

function ok(label) {
  checks.push(`PASS: ${label}`);
}

function fail(label) {
  errors.push(`FAIL: ${label}`);
}

function extractFrontmatter(content) {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  return match ? match[1] : null;
}

function getYamlKey(frontmatter, key) {
  const regex = new RegExp(`^${key}:\\s*(.*)$`, 'm');
  const match = frontmatter.match(regex);
  return match ? match[1].trim() : null;
}

// 1. Check AGENTS.md
const agentsMdPath = path.join(root, 'AGENTS.md');
if (!fs.existsSync(agentsMdPath)) {
  fail('AGENTS.md missing at repository root');
} else {
  const content = fs.readFileSync(agentsMdPath, 'utf8');
  if (content.startsWith('---')) {
    fail('AGENTS.md must NOT contain YAML frontmatter');
  } else if (Buffer.byteLength(content, 'utf8') > 24_000) {
    fail('AGENTS.md exceeds Antigravity 24KB per-file rule limit');
  } else {
    ok(`AGENTS.md valid (${Buffer.byteLength(content, 'utf8')} bytes, no frontmatter)`);
  }
}

// 2. Check .agents/rules/*.md
const VALID_TRIGGERS = new Set(['always_on', 'model_decision', 'glob', 'manual']);
const rulesDir = path.join(root, '.agents', 'rules');
if (!fs.existsSync(rulesDir)) {
  fail('.agents/rules directory missing');
} else {
  const ruleFiles = fs.readdirSync(rulesDir).filter((f) => f.endsWith('.md'));
  if (ruleFiles.length === 0) fail('No .md files found in .agents/rules/');
  for (const file of ruleFiles) {
    const full = path.join(rulesDir, file);
    const fm = extractFrontmatter(fs.readFileSync(full, 'utf8'));
    if (!fm) {
      fail(`.agents/rules/${file} missing YAML frontmatter`);
      continue;
    }
    const trigger = getYamlKey(fm, 'trigger');
    if (!trigger || !VALID_TRIGGERS.has(trigger)) {
      fail(`.agents/rules/${file} has invalid trigger "${trigger}"`);
      continue;
    }
    if (trigger === 'glob' && !getYamlKey(fm, 'globs') && !getYamlKey(fm, 'glob')) {
      fail(`.agents/rules/${file} uses trigger: glob without globs field`);
      continue;
    }
    if (trigger === 'model_decision' && !getYamlKey(fm, 'description')) {
      fail(`.agents/rules/${file} uses trigger: model_decision without description`);
      continue;
    }
    ok(`Rule .agents/rules/${file} (trigger: ${trigger})`);
  }
}

// 3. Check .agents/agents/<name>/agent.md
const EXPECTED_SUBAGENTS = [
  'spartan-planner',
  'spartan-generator',
  'spartan-triage-analyst',
  'spartan-healer',
  'spartan-qa-reviewer',
  'spartan-contract-auditor',
  'spartan-pr-publisher',
];
const agentsDir = path.join(root, '.agents', 'agents');
if (!fs.existsSync(agentsDir)) {
  fail('.agents/agents directory missing');
} else {
  const entries = fs
    .readdirSync(agentsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory());
  for (const expected of EXPECTED_SUBAGENTS) {
    if (!entries.some((d) => d.name === expected)) {
      fail(`Expected STLC subagent "${expected}" not found in .agents/agents/`);
    }
  }
  for (const dir of entries) {
    const agentFile = path.join(agentsDir, dir.name, 'agent.md');
    if (!fs.existsSync(agentFile)) {
      fail(`.agents/agents/${dir.name}/agent.md missing`);
      continue;
    }
    const fm = extractFrontmatter(fs.readFileSync(agentFile, 'utf8'));
    if (!fm) {
      fail(`.agents/agents/${dir.name}/agent.md missing YAML frontmatter`);
      continue;
    }
    const name = getYamlKey(fm, 'name');
    const description = getYamlKey(fm, 'description');
    const hasTools = /^tools:/m.test(fm);
    if (!name || !description) {
      fail(`.agents/agents/${dir.name}/agent.md missing name or description`);
      continue;
    }
    if (name !== dir.name) {
      fail(`.agents/agents/${dir.name}/agent.md name "${name}" does not match folder "${dir.name}"`);
      continue;
    }
    if (hasTools) {
      fail(`.agents/agents/${dir.name}/agent.md specifies tools: (omit to prevent CLI hang bug)`);
      continue;
    }
    ok(`Subagent ${name} (.agents/agents/${dir.name}/agent.md)`);
  }
}

// 4. Check .agents/skills/<name>/SKILL.md
const skillsDir = path.join(root, '.agents', 'skills');
if (!fs.existsSync(skillsDir)) {
  fail('.agents/skills directory missing');
} else {
  const skillDirs = fs
    .readdirSync(skillsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory());
  if (!skillDirs.some((d) => d.name === 'test-automation-lifecycle')) {
    fail('Required orchestrator skill "test-automation-lifecycle" not found in .agents/skills/');
  }
  for (const dir of skillDirs) {
    const skillFile = path.join(skillsDir, dir.name, 'SKILL.md');
    if (!fs.existsSync(skillFile)) {
      fail(`.agents/skills/${dir.name}/SKILL.md missing`);
      continue;
    }
    const fm = extractFrontmatter(fs.readFileSync(skillFile, 'utf8'));
    if (!fm) {
      fail(`.agents/skills/${dir.name}/SKILL.md missing YAML frontmatter`);
      continue;
    }
    const name = getYamlKey(fm, 'name');
    const description = getYamlKey(fm, 'description');
    if (!name || !description) {
      fail(`.agents/skills/${dir.name}/SKILL.md missing name or description`);
      continue;
    }
    if (name !== dir.name) {
      fail(`.agents/skills/${dir.name}/SKILL.md name "${name}" does not match folder "${dir.name}"`);
      continue;
    }
    ok(`Skill /${name} (.agents/skills/${dir.name}/SKILL.md)`);
  }
}

// 5. Check .agents/hooks.json & test hook scripts
const hooksJsonPath = path.join(root, '.agents', 'hooks.json');
if (!fs.existsSync(hooksJsonPath)) {
  fail('.agents/hooks.json missing');
} else {
  try {
    const hooksConfig = JSON.parse(fs.readFileSync(hooksJsonPath, 'utf8'));
    ok(`hooks.json parsed (${Object.keys(hooksConfig).length} named hooks)`);

    // Dry-run SessionStart hook
    const sessionOut = execFileSync(
      'node',
      [path.join(root, '.agents', 'hooks', 'session-start.mjs')],
      {
        cwd: path.join(root, '.agents'),
        input: JSON.stringify({ hookEventName: 'SessionStart', cwd: root }),
        encoding: 'utf8',
      },
    );
    const sessionParsed = JSON.parse(sessionOut);
    if (!Array.isArray(sessionParsed.injectSteps) || sessionParsed.injectSteps.length === 0) {
      fail('session-start.mjs did not return valid injectSteps');
    } else {
      ok('Hook session-start.mjs returned valid SessionStart JSON');
    }

    // Dry-run Stop hook (continuationActive=true fast exit + normal NO_TOOL_CALL check)
    const stopOut = execFileSync(
      'node',
      [path.join(root, '.agents', 'hooks', 'stop-quality-gate.mjs')],
      {
        cwd: path.join(root, '.agents'),
        input: JSON.stringify({
          hookEventName: 'Stop',
          cwd: root,
          continuationActive: false,
          terminationReason: 'NO_TOOL_CALL',
        }),
        encoding: 'utf8',
      },
    );
    const stopParsed = JSON.parse(stopOut);
    if (!stopParsed.decision) {
      fail('stop-quality-gate.mjs did not return a decision field');
    } else {
      ok(`Hook stop-quality-gate.mjs returned valid Stop JSON (decision: ${stopParsed.decision})`);
    }
  } catch (err) {
    fail(`hooks.json or hook execution error: ${err instanceof Error ? err.message : String(err)}`);
  }
}

// 6. Check .agents/workflows/*.py syntax (allowing top-level `await` as supported by Antigravity run_workflow)
const workflowsDir = path.join(root, '.agents', 'workflows');
if (!fs.existsSync(workflowsDir)) {
  fail('.agents/workflows directory missing');
} else {
  const pyFiles = fs.readdirSync(workflowsDir).filter((f) => f.endsWith('.py'));
  if (pyFiles.length === 0) fail('No workflow .py files found in .agents/workflows/');
  for (const file of pyFiles) {
    const full = path.join(workflowsDir, file);
    try {
      execFileSync(
        'python3',
        [
          '-c',
          `import ast, sys; src = open(sys.argv[1]).read(); compile(src, sys.argv[1], 'exec', flags=ast.PyCF_ALLOW_TOP_LEVEL_AWAIT)`,
          full,
        ],
        { stdio: 'pipe' },
      );
      ok(`Workflow .agents/workflows/${file} syntax valid (top-level await supported)`);
    } catch (err) {
      fail(
        `Workflow .agents/workflows/${file} syntax error: ${err?.stderr ? String(err.stderr).trim() : err}`,
      );
    }
  }
}

// 7. Check seed test & specs
if (fs.existsSync(path.join(root, 'tests', 'seed.spec.ts'))) {
  ok('Seed test tests/seed.spec.ts present');
} else {
  fail('tests/seed.spec.ts missing');
}

const specsDir = path.join(root, 'specs');
if (fs.existsSync(specsDir) && fs.readdirSync(specsDir).some((f) => f.endsWith('.plan.md'))) {
  ok('Living test plans found in specs/*.plan.md');
} else {
  fail('No specs/*.plan.md files found');
}

for (const line of checks) console.log(line);
if (errors.length > 0) {
  console.error('\nValidation Errors:');
  for (const err of errors) console.error(err);
  process.exit(1);
}

console.log(`\nAll ${checks.length} Antigravity agentic framework checks passed!`);
