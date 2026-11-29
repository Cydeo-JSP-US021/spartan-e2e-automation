#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const jsonMode = args.includes('--json');
const customFileArg = args.find((arg) => !arg.startsWith('--'));
const junitPath = path.resolve(process.cwd(), customFileArg || 'test-results/junit-results.xml');

function decodeXml(str = '') {
  return str
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

function parseAttributes(attrString) {
  const attrs = {};
  const attrRegex = /([a-zA-Z0-9_:-]+)="([^"]*)"/g;
  let match;
  while ((match = attrRegex.exec(attrString)) !== null) {
    attrs[match[1]] = decodeXml(match[2]);
  }
  return attrs;
}

function classifyFailure(message, details) {
  const combined = `${message}\n${details}`;
  if (
    /did not become ready|ECONNRESET|ETIMEDOUT|ENOTFOUND|502|503|504|net::ERR_CONNECTION/i.test(
      combined,
    )
  ) {
    return { category: 'INFRA_COLD_START', action: 'RETRY_WARMUP' };
  }
  if (/strict mode violation|locator\(|getByRole|getByLabel|waiting for locator/i.test(combined)) {
    return { category: 'SELECTOR_DRIFT', action: 'HEAL' };
  }
  if (/Timeout \d+ms exceeded|toBeVisible|toHaveURL|toHaveCount/i.test(combined)) {
    return { category: 'FLAKY_TIMING', action: 'HEAL' };
  }
  if (
    /Expected: 200|Expected: 201|Expected: 400|Expected: 404|httpStatus|validationExceptions|Spartan\./i.test(
      combined,
    )
  ) {
    if (/Received: 500|INTERNAL_SERVER_ERROR/i.test(combined)) {
      return { category: 'APP_REGRESSION', action: 'ESCALATE_APP_BUG' };
    }
    return { category: 'CONTRACT_DRIFT', action: 'AUDIT_CONTRACT_AND_HEAL' };
  }
  if (/already exists|Cleanup|unique|duplicate/i.test(combined)) {
    return { category: 'DATA_HYGIENE', action: 'HEAL' };
  }
  return { category: 'APP_REGRESSION', action: 'INVESTIGATE_AND_HEAL' };
}

function extractLocation(details, classname) {
  const locMatch = details.match(/(tests\/[^\s:()]+\.ts:\d+(?::\d+)?)/);
  if (locMatch) return locMatch[1];
  return classname || 'unknown';
}

if (!fs.existsSync(junitPath)) {
  const missing = {
    status: 'NO_RESULTS',
    junitPath,
    message: 'JUnit results file not found. Run a Playwright test command first.',
  };
  console.log(jsonMode ? JSON.stringify(missing, null, 2) : `[Triage] ${missing.message} (${junitPath})`);
  process.exit(0);
}

const xml = fs.readFileSync(junitPath, 'utf8');
const rootMatch = xml.match(/<testsuites([^>]*)>/);
const rootAttrs = rootMatch ? parseAttributes(rootMatch[1]) : {};

const testcaseRegex = /<testcase([^>]*?)(?:\/>|>([\s\S]*?)<\/testcase>)/g;
const failures = [];
let total = 0;
let skipped = 0;
let passed = 0;

let tcMatch;
while ((tcMatch = testcaseRegex.exec(xml)) !== null) {
  const attrs = parseAttributes(tcMatch[1]);
  const body = tcMatch[2] || '';
  total += 1;

  const failureMatch = body.match(/<failure([^>]*)>([\s\S]*?)<\/failure>/);
  const skippedMatch = body.match(/<skipped\b/);

  if (failureMatch) {
    const failAttrs = parseAttributes(failureMatch[1]);
    const rawDetail = decodeXml(failureMatch[2].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')).trim();
    const message = failAttrs.message || rawDetail.split('\n')[0] || 'Test failed';
    const { category, action } = classifyFailure(message, rawDetail);
    failures.push({
      name: attrs.name || 'unnamed',
      classname: attrs.classname || '',
      location: extractLocation(rawDetail, attrs.classname),
      timeSeconds: Number(attrs.time || 0),
      category,
      recommendedAction: action,
      message: message.slice(0, 260),
      snippet: rawDetail.split('\n').slice(0, 8).join('\n'),
    });
  } else if (skippedMatch) {
    skipped += 1;
  } else {
    passed += 1;
  }
}

const summary = {
  status: failures.length === 0 ? 'PASSED' : 'FAILED',
  junitPath: path.relative(process.cwd(), junitPath),
  total,
  passed,
  failed: failures.length,
  skipped,
  durationSeconds: Number(rootAttrs.time || 0),
  failures,
};

if (jsonMode) {
  console.log(JSON.stringify(summary, null, 2));
} else {
  console.log(`=== Spartan Test Triage Summary (${summary.status}) ===`);
  console.log(`Source:   ${summary.junitPath}`);
  console.log(
    `Totals:   ${summary.total} total | ${summary.passed} passed | ${summary.failed} failed | ${summary.skipped} skipped (${summary.durationSeconds.toFixed(2)}s)`,
  );
  if (failures.length === 0) {
    console.log('Failures: None — suite is green.');
  } else {
    console.log('\nFailures:');
    failures.forEach((f, idx) => {
      console.log(`  ${idx + 1}. [${f.category}] ${f.name}`);
      console.log(`     Location: ${f.location}`);
      console.log(`     Action:   ${f.recommendedAction}`);
      console.log(`     Message:  ${f.message}`);
    });
  }
}
