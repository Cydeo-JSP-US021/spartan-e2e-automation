#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const jsonMode = process.argv.includes('--json');

function loadEnvBaseUrl() {
  if (process.env.BASE_URL) return process.env.BASE_URL.replace(/\/+$/, '');
  const envFile = path.resolve(process.cwd(), '.env');
  if (fs.existsSync(envFile)) {
    const content = fs.readFileSync(envFile, 'utf8');
    const match = content.match(/^BASE_URL\s*=\s*(.+)$/m);
    if (match) return match[1].trim().replace(/^['"]|['"]$/g, '').replace(/\/+$/, '');
  }
  return 'https://spartan-app-new-nonsecure.onrender.com';
}

const EXPECTED_ENDPOINTS = [
  'GET /api/v2/hello',
  'GET /api/v2/spartans',
  'POST /api/v2/spartans',
  'GET /api/v2/spartans/{id}',
  'PUT /api/v2/spartans/{id}',
  'PATCH /api/v2/spartans/{id}',
  'DELETE /api/v2/spartans/{id}',
  'GET /api/v2/spartans/search',
];

const EXPECTED_SCHEMAS = {
  SpartanDTO: ['id', 'name', 'gender', 'phone'],
  SpartanPartialUpdateDTO: ['name', 'gender', 'phone'],
  ResponseWrapper: ['message', 'totalElement', 'data'],
  ExceptionWrapper: ['message', 'httpStatus', 'localDateTime', 'errorCount', 'validationExceptions'],
};

async function fetchWithRetry(url, attempts = 4) {
  let lastErr;
  for (let i = 1; i <= attempts; i++) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 20_000);
      const res = await fetch(url, {
        headers: { Accept: 'application/json, text/plain' },
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (res.ok) return res;
      lastErr = new Error(`HTTP ${res.status} from ${url}`);
    } catch (err) {
      lastErr = err;
    }
    if (i < attempts) {
      await new Promise((r) => setTimeout(r, i * 2500));
    }
  }
  throw lastErr;
}

async function main() {
  const baseUrl = loadEnvBaseUrl();
  const report = {
    status: 'IN_SYNC',
    baseUrl,
    openapiVersion: null,
    checkedAt: new Date().toISOString(),
    healthCheck: null,
    endpoints: {
      expectedCount: EXPECTED_ENDPOINTS.length,
      liveCount: 0,
      missingFromLive: [],
      addedInLive: [],
    },
    schemas: {
      missingSchemas: [],
      fieldDrift: [],
    },
    securitySchemesDetected: [],
    knownQuirks: [
      'OpenAPI models list/search as SpartanDTOList while live API returns a direct JSON array.',
      'OpenAPI lists ExceptionWrapper.httpStatus with numeric prefix while live API returns enum name only.',
    ],
    error: null,
  };

  try {
    // 1. Warmup / health probe
    const helloRes = await fetchWithRetry(`${baseUrl}/api/v2/hello`);
    const helloText = (await helloRes.text()).trim();
    report.healthCheck = { status: helloRes.status, body: helloText };

    // 2. Fetch live OpenAPI 3.0 spec
    const docsRes = await fetchWithRetry(`${baseUrl}/v3/api-docs`);
    const spec = await docsRes.json();
    report.openapiVersion = spec.openapi || 'unknown';

    // 3. Compare endpoints
    const liveEndpoints = [];
    for (const [p, methodsObj] of Object.entries(spec.paths || {})) {
      for (const method of Object.keys(methodsObj || {})) {
        const upper = method.toUpperCase();
        if (['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'].includes(upper)) {
          liveEndpoints.push(`${upper} ${p}`);
        }
      }
    }
    report.endpoints.liveCount = liveEndpoints.length;
    report.endpoints.missingFromLive = EXPECTED_ENDPOINTS.filter((e) => !liveEndpoints.includes(e));
    report.endpoints.addedInLive = liveEndpoints.filter((e) => !EXPECTED_ENDPOINTS.includes(e));

    // 4. Compare expected DTO schemas
    const schemas = spec.components?.schemas || {};
    for (const [schemaName, expectedFields] of Object.entries(EXPECTED_SCHEMAS)) {
      const schemaDef = schemas[schemaName];
      if (!schemaDef) {
        report.schemas.missingSchemas.push(schemaName);
        continue;
      }
      const liveFields = Object.keys(schemaDef.properties || {});
      const missingFields = expectedFields.filter((f) => !liveFields.includes(f));
      const addedFields = liveFields.filter((f) => !expectedFields.includes(f));
      if (missingFields.length > 0 || addedFields.length > 0) {
        report.schemas.fieldDrift.push({ schema: schemaName, missingFields, addedFields });
      }
    }

    // 5. Check security schemes (auth changes)
    report.securitySchemesDetected = Object.keys(spec.components?.securitySchemes || {});

    const hasDrift =
      report.endpoints.missingFromLive.length > 0 ||
      report.endpoints.addedInLive.length > 0 ||
      report.schemas.missingSchemas.length > 0 ||
      report.schemas.fieldDrift.length > 0 ||
      report.securitySchemesDetected.length > 0 ||
      helloText !== 'Hello World!';

    report.status = hasDrift ? 'DRIFT_DETECTED' : 'IN_SYNC';
  } catch (err) {
    report.status = 'UNREACHABLE';
    report.error = err instanceof Error ? err.message : String(err);
  }

  if (jsonMode) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`=== Spartan OpenAPI Contract Audit (${report.status}) ===`);
    console.log(`Base URL: ${report.baseUrl}`);
    if (report.error) {
      console.log(`Error:    ${report.error}`);
    } else {
      console.log(`OpenAPI:  ${report.openapiVersion}`);
      console.log(`Health:   HTTP ${report.healthCheck.status} ("${report.healthCheck.body}")`);
      console.log(
        `Endpoints: ${report.endpoints.liveCount} live / ${report.endpoints.expectedCount} expected`,
      );
      if (report.endpoints.missingFromLive.length) {
        console.log(`  Missing: ${report.endpoints.missingFromLive.join(', ')}`);
      }
      if (report.endpoints.addedInLive.length) {
        console.log(`  Added:   ${report.endpoints.addedInLive.join(', ')}`);
      }
      if (report.schemas.missingSchemas.length) {
        console.log(`  Missing Schemas: ${report.schemas.missingSchemas.join(', ')}`);
      }
      if (report.schemas.fieldDrift.length) {
        console.log(`  Schema Field Drift: ${JSON.stringify(report.schemas.fieldDrift)}`);
      }
      if (report.securitySchemesDetected.length) {
        console.log(`  Security Schemes Added: ${report.securitySchemesDetected.join(', ')}`);
      }
      if (report.status === 'IN_SYNC') {
        console.log('Result:   All expected endpoints and DTO schemas match live /v3/api-docs.');
      }
    }
  }

  process.exit(report.status === 'UNREACHABLE' ? 1 : 0);
}

main();
