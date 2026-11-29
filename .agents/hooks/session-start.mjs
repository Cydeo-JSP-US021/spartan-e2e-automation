#!/usr/bin/env node
/**
 * Antigravity SessionStart Hook
 * Injects concise workspace STLC orientation and shared Render DB guardrails once per session.
 */
import fs from 'node:fs';

function readStdin() {
  try {
    return fs.readFileSync(0, 'utf8');
  } catch {
    return '{}';
  }
}

readStdin();

const message = [
  'Spartan Agentic E2E Framework active.',
  'Primary Orchestrator Skill: /test-automation-lifecycle (drives Stage 1 Explore/Plan -> Stage 7 PR creation).',
  'Stage Skills: /plan-spartan-tests, /generate-spartan-tests, /triage-test-run, /heal-spartan-tests, /audit-spartan-contract.',
  'Custom Subagents (/agents): spartan-planner, spartan-generator, spartan-triage-analyst, spartan-healer, spartan-qa-reviewer, spartan-contract-auditor, spartan-pr-publisher.',
  'Safety Invariant: Target Render DB is shared — never mutate pre-existing records; always use TestDataFactory + seededSpartan/cleanupTracker.',
].join(' ');

const output = {
  injectSteps: [
    {
      systemMessage: {
        systemMessage: message,
      },
    },
  ],
};

process.stdout.write(JSON.stringify(output));
